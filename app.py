from dotenv import load_dotenv
from flask import Flask, render_template, request, jsonify
import os
import cv2
import numpy as np
import torch
import base64
from pymongo import MongoClient
from bson import ObjectId
from ultralytics import YOLO
from facenet_pytorch import InceptionResnetV1
from PIL import Image
load_dotenv()

def get_face_embedding(image, box):
    x1, y1, x2, y2 = map(int, box)
    face = image[y1:y2, x1:x2]  # Crop face region
    face = cv2.resize(face, (160, 160))  # Resize for FaceNet
    face = Image.fromarray(face)
    face = np.array(face).astype(np.float32) / 255.0  # Normalize
    face = torch.tensor(face).permute(2, 0, 1).unsqueeze(0)  # Convert to tensor
    embedding = facenet(face).detach().numpy().flatten()
    return embedding

app = Flask(__name__)

UPLOAD_FOLDER = 'uploads'
os.makedirs(UPLOAD_FOLDER, exist_ok=True)
app.config['UPLOAD_FOLDER'] = UPLOAD_FOLDER

model = YOLO('yolov10n-face.pt')
facenet = InceptionResnetV1(pretrained='vggface2').eval()


mongo_uri = os.getenv("MONGO_URI")

if not mongo_uri:
    raise ValueError("MongoDB URI not found. Check .env file.")

client = MongoClient(mongo_uri)

db = client.TRACKNFIND
missing_persons_collection = db.missing_persons
latest_upload_collection = db.latest_upload


@app.route('/')
def main():
    return render_template('tracknfindmain.html')


@app.route('/about')
def about():
    return render_template('aboutus.html')

@app.route('/index')
def index():
    return render_template('index.html')

@app.route('/detect')
def detect():
    return render_template('detect.html')

@app.route('/upload', methods=['POST'])
def upload():
    try:
        if 'file' not in request.files:
            return jsonify({'error': 'No file part'}), 400

        file = request.files['file']
        if file.filename == '':
            return jsonify({'error': 'No selected file'}), 400

        filename = os.path.join(app.config['UPLOAD_FOLDER'], file.filename)
        file.save(filename)

        image = cv2.imread(filename)
        results = model(image)
        faces = results[0].boxes.xyxy.cpu().numpy()
        if len(faces) == 0:
            return jsonify({'error': 'No face detected'}), 400

        face_encoding = get_face_embedding(image, faces[0])

        missing_person_data = {
            "name": request.form.get('name', 'Unknown'),
            "age": request.form.get('age', 'Unknown'),
            "last_seen": request.form.get('last_seen', 'Unknown'),
            "description": request.form.get('description', 'No description'),
            "image_filename": file.filename,
            "encoding": face_encoding.tolist(),
            "status": "Missing",
        }
        result = missing_persons_collection.insert_one(missing_person_data)

        latest_upload_collection.delete_many({})
        latest_upload_collection.insert_one({"_id": result.inserted_id, "encoding": face_encoding.tolist()})

        return render_template('index.html', message='Upload successful', person_id=str(result.inserted_id))
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@app.route('/process_webcam', methods=['POST'])
def process_webcam():
    try:
        data = request.get_json()
        image_data = data.get("image")

        if not image_data:
            return jsonify({"error": "No image data received"}), 400

        encoded_data = image_data.split(",")[1]
        decoded_image = base64.b64decode(encoded_data)
        np_arr = np.frombuffer(decoded_image, np.uint8)
        frame = cv2.imdecode(np_arr, cv2.IMREAD_COLOR)

        latest_person = latest_upload_collection.find_one({}, {"_id": 1, "encoding": 1})
        if not latest_person:
            return jsonify({"error": "No recent upload found"}), 500

        latest_encoding = np.array(latest_person["encoding"], dtype=np.float32)
        latest_id = str(latest_person["_id"])

        results = model(frame)
        faces = results[0].boxes.xyxy.cpu().numpy()
        if not faces.any():
            return jsonify({"message": "No face detected", "image": None, "continue": True}), 200

        match_found = False
        person_info = None

        for face in faces:
            x1, y1, x2, y2 = [int(coord) for coord in face]
            detected_face_encoding = get_face_embedding(frame, face)
            distance = np.linalg.norm(detected_face_encoding - latest_encoding)
            if distance < 0.8:
                match_found = True
                cv2.rectangle(frame, (x1, y1), (x2, y2), (0, 255, 0), 4)
                missing_persons_collection.update_one(
                    {"_id": ObjectId(latest_id)},
                    {"$set": {"status": "Found"}}
                )
                person_info = missing_persons_collection.find_one(
                    {"_id": ObjectId(latest_id)},
                    {"_id": 0, "name": 1, "age": 1, "last_seen": 1, "description": 1}
                )
            else:
                cv2.rectangle(frame, (x1, y1), (x2, y2), (0, 0, 255), 4)

        _, buffer = cv2.imencode('.jpg', frame)
        processed_image_base64 = base64.b64encode(buffer).decode('utf-8')

        return jsonify({
            "message": "Match found" if match_found else "No match found",
            "person_info": person_info,
            "image": f"data:image/jpeg;base64,{processed_image_base64}",
            "continue": not match_found
        })
    except Exception as e:
        return jsonify({"error": str(e)}), 500

if __name__ == '__main__':
    app.run(debug=True)