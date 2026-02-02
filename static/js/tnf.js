document.addEventListener("DOMContentLoaded", function () {
    const logo = document.querySelector(".logo");
    const intro = document.querySelector(".intro");
    const navbar = document.querySelector(".navbar");

    gsap.to(logo, {
        opacity: 1,
        duration: 2,
        y: 0,
        ease: "power2.out"
    });

    gsap.to(intro, {
        delay: 3,
        opacity: 0,
        duration: 1,
        onComplete: function () {
            intro.style.display = "none";
            navbar.style.display = "flex"; // Show the navbar after animation
        }
    });
});

document.addEventListener("DOMContentLoaded", function() {
  setTimeout(() => {
      document.querySelector(".intro").style.animation = "fadeOut 1s forwards";
      setTimeout(() => {
          document.querySelector(".intro").style.display = "none";
          document.querySelector(".main-content").style.display = "block";
      }, 1000); // Matches fadeOut duration
  }, 2000); // Delay before fading out
});

// Scroll animations for sections
document.addEventListener("scroll", () => {
    let sections = document.querySelectorAll("section");
    sections.forEach(sec => {
        let rect = sec.getBoundingClientRect();
        if (rect.top < window.innerHeight - 100) {
            sec.style.opacity = 1;
            sec.style.transform = "translateY(0)";
        }
    });
});

// Contact form alert
document.querySelector("form").addEventListener("submit", (e) => {
    e.preventDefault();
    alert("Thank you for reaching out! We'll get back to you soon.");
});


    console.clear()
console.log('lsakdfalskjdflnksd')

const config = {
  src: 'https://s3-us-west-2.amazonaws.com/s.cdpn.io/175711/open-peeps-sheet.png',
  rows: 15,
  cols: 7
}

// UTILS

const randomRange = (min, max) => min + Math.random() * (max - min)

const randomIndex = (array) => randomRange(0, array.length) | 0

const removeFromArray = (array, i) => array.splice(i, 1)[0]

const removeItemFromArray = (array, item) => removeFromArray(array, array.indexOf(item))

const removeRandomFromArray = (array) => removeFromArray(array, randomIndex(array))

const getRandomFromArray = (array) => (
  array[randomIndex(array) | 0]
)

// TWEEN FACTORIES

const resetPeep = ({ stage, peep }) => {
  const direction = Math.random() > 0.5 ? 1 : -1
  // using an ease function to skew random to lower values to help hide that peeps have no legs
  const offsetY = 100 - 250 * gsap.parseEase('power2.in')(Math.random())
  const startY = stage.height - peep.height + offsetY
  let startX
  let endX
  
  if (direction === 1) {
    startX = -peep.width
    endX = stage.width
    peep.scaleX = 1
  } else {
    startX = stage.width + peep.width
    endX = 0
    peep.scaleX = -1
  }
  
  peep.x = startX
  peep.y = startY
  peep.anchorY = startY
  
  return {
    startX,
    startY,
    endX
  }
}

const normalWalk = ({ peep, props }) => {
  const {
    startX,
    startY,
    endX
  } = props

  const xDuration = 80
  const yDuration = 0.50
  
  const tl = gsap.timeline()
  tl.timeScale(randomRange(0.5, 1.5))
  tl.to(peep, {
    duration: xDuration,
    x: endX,
    ease: 'none'
  }, 0)
  tl.to(peep, {
    duration: yDuration,
    repeat: xDuration / yDuration,
    yoyo: true,
    y: startY - 10
  }, 0)
    
  return tl
}

const walks = [
  normalWalk,
]

// CLASSES

class Peep {
  constructor({
    image,
    rect,
  }) {
    this.image = image
    this.setRect(rect)
    
    this.x = 0
    this.y = 0
    this.anchorY = 0
    this.scaleX = 1
    this.walk = null
  }
  
  setRect (rect) {
    this.rect = rect
    this.width = rect[2]
    this.height = rect[3]
    
    this.drawArgs = [
      this.image,
      ...rect,
      0, 0, this.width, this.height
    ]  
  }
  
  render (ctx) {
    ctx.save()
    ctx.translate(this.x, this.y)
    ctx.scale(this.scaleX, 1)
    ctx.drawImage(...this.drawArgs)
    ctx.restore()
  }
}

// MAIN

const img = document.createElement('img')
img.onload = init
img.src = config.src

const canvas = document.querySelector('#canvas')
const ctx = canvas.getContext('2d')

const stage = {
  width: 0,
  height: 0,
}

const allPeeps = []
const availablePeeps = []
const crowd = []


function init () {  
  createPeeps()
  
  // resize also (re)populates the stage
  resize()

  gsap.ticker.add(render)
  window.addEventListener('resize', resize)
}

function createPeeps () {
  const {
    rows,
    cols
  } = config
  const {
    naturalWidth: width,
    naturalHeight: height
  } = img
  const total = rows * cols
  const rectWidth = width / rows
  const rectHeight = height / cols
  
  for (let i = 0; i < total; i++) {
    allPeeps.push(new Peep({
      image: img,
      rect: [
        (i % rows) * rectWidth,
        (i / rows | 0) * rectHeight,
        rectWidth,
        rectHeight,
      ]
    }))
  }  
}

function resize () {
  stage.width = canvas.clientWidth
  stage.height = canvas.clientHeight
  canvas.width = stage.width * devicePixelRatio
  canvas.height = stage.height * devicePixelRatio
  
  crowd.forEach((peep) => {
    peep.walk.kill()
  })
  
  crowd.length = 0
  availablePeeps.length = 0
  availablePeeps.push(...allPeeps)
  
  initCrowd()
}

function initCrowd () {
  while (availablePeeps.length) {
    // setting random tween progress spreads the peeps out
    addPeepToCrowd().walk.progress(Math.random())
  }
}

function addPeepToCrowd () {
  const peep = removeRandomFromArray(availablePeeps)
  const walk = getRandomFromArray(walks)({
    peep,
    props: resetPeep({
      peep,
      stage,
    })
  }).eventCallback('onComplete', () => {
    removePeepFromCrowd(peep)
    addPeepToCrowd()
  })
  
  peep.walk = walk
  
  crowd.push(peep)
  crowd.sort((a, b) => a.anchorY - b.anchorY)
  
  return peep
}
 
function createSpeechBubble(x, y, message) {
            const bubble = document.createElement("div");
            bubble.classList.add("speech-bubble");
            bubble.innerText = message;
            document.body.appendChild(bubble);
            
            bubble.style.left = `${x - 20}px`;
            bubble.style.top = `${y - 60}px`;

            gsap.to(bubble, { opacity: 1, scale: 1, duration: 0.5, ease: "power2.out" });
            setTimeout(() => {
                gsap.to(bubble, { opacity: 0, scale: 0.8, duration: 0.5, ease: "power2.in", onComplete: () => bubble.remove() });
            }, 3000);
        }

        function randomSpeechBubble() {
            if (crowd.length === 0) return;
            const peep = crowd[Math.floor(Math.random() * crowd.length)];
            createSpeechBubble(peep.x, peep.y, messages[Math.floor(Math.random() * messages.length)]);
        }

        setInterval(randomSpeechBubble, 5000);
function removePeepFromCrowd (peep) {
  removeItemFromArray(crowd, peep)
  availablePeeps.push(peep)
}

function render () {
  canvas.width = canvas.width
  ctx.save()
  ctx.scale(devicePixelRatio, devicePixelRatio)
  
  crowd.forEach((peep) => {
    peep.render(ctx)
  })
  
  ctx.restore()
}

const messages = [
            "Oh no! I can't find my friend!",
            "Has anyone seen my son?",
            "Where did my brother go?",
            "I lost my sister!",
            "Help! I can't find my family!",
            "So many people, so much noise, ughhh"
          
        ];

        function createSpeechBubble(x, y, message) {
            const bubble = document.createElement("div");
            bubble.classList.add("speech-bubble");
            bubble.innerText = message;
            document.body.appendChild(bubble);
            
            bubble.style.left = `${x}px`;
            bubble.style.top = `${y - 50}px`;

            gsap.to(bubble, { opacity: 1, scale: 1, duration: 0.5, ease: "power2.out" });
            setTimeout(() => {
                gsap.to(bubble, { opacity: 0, scale: 0.8, duration: 0.5, ease: "power2.in", onComplete: () => bubble.remove() });
            }, 3000);
        }

        function randomSpeechBubble() {
            const x = Math.random() * window.innerWidth * 0.8;
            const y = Math.random() * window.innerHeight * 0.8 + 100;
            const message = messages[Math.floor(Math.random() * messages.length)];
            createSpeechBubble(x, y, message);
        }

        setInterval(randomSpeechBubble, 5000);

        function showPopup() {
            const popup = document.getElementById("popup");
            gsap.to(popup, { opacity: 1, duration: 1, ease: "power2.out" });
            setTimeout(() => {
                gsap.to(popup, { opacity: 0, duration: 1, ease: "power2.in" });
            }, 5000);
        }
        
        setTimeout(showPopup, 3000);

        document.addEventListener("DOMContentLoaded", function() {
          let surveillanceSection = document.querySelector(".smart-surveillance");
      
          function checkScroll() {
              let sectionPosition = surveillanceSection.getBoundingClientRect().top;
              let screenPosition = window.innerHeight / 1.3;
      
              if (sectionPosition < screenPosition) {
                  surveillanceSection.classList.add("visible");
              }
          }
      
          window.addEventListener("scroll", checkScroll);
      });
     
      document.addEventListener("DOMContentLoaded", function () {
        const cctvCamera = document.getElementById("cctvCamera");
        const ledLight = document.querySelector(".led-light");
    
        let isFollowing = false; // Flag to check if camera should follow mouse
    
        // Pause scanning on hover, resume on leave
        cctvCamera.addEventListener("mouseenter", function () {
            cctvCamera.style.animation = "none"; // Stop scan animation
            ledLight.style.animation = "blink 0.3s infinite alternate"; // Blink faster
            isFollowing = true; // Start mouse tracking
        });
    
        cctvCamera.addEventListener("mouseleave", function () {
            cctvCamera.style.animation = "scan 3s infinite alternate ease-in-out"; // Resume scan
            ledLight.style.animation = "blink 1s infinite alternate"; // Normal blink
            isFollowing = false; // Stop mouse tracking
        });
    
        // Camera follows mouse when hovered
        document.addEventListener("mousemove", function (e) {
            if (isFollowing) {
                let x = (e.clientX / window.innerWidth) * 20 - 10; // Map mouse X position
                cctvCamera.style.transform = `rotate(${x}deg)`;
            }
        });
    });

    
    document.addEventListener("DOMContentLoaded", function() {
      document.querySelectorAll(".step").forEach((step, index) => {
          setTimeout(() => {
              step.style.opacity = "1";
              step.style.transform = "translateY(0)";
          }, index * 300);
      });
  });

  document.addEventListener("DOMContentLoaded", function () {
    let testimonials = document.querySelectorAll(".testimonial");
    let index = 0;
    
    function showNextTestimonial() {
        gsap.to(testimonials[index], { opacity: 0, x: -50, duration: 0.5, ease: "power2.inOut", onComplete: () => {
            testimonials[index].classList.remove("active"); // Hide current

            index = (index + 1) % testimonials.length; // Move to next
            testimonials[index].classList.add("active"); // Show new
            
            gsap.fromTo(testimonials[index], 
                { opacity: 0, x: 50 }, 
                { opacity: 1, x: 0, duration: 0.5, ease: "power2.inOut" }
            );
        }});
    }

    setInterval(showNextTestimonial, 4000); // Switch every 4 sec
});

document.addEventListener("DOMContentLoaded", function () {
  gsap.from(".logo", { duration: 1, opacity: 0, y: -50, ease: "power2.out" });
  gsap.from(".navbar", { duration: 1, opacity: 0, y: -50, ease: "power2.out", delay: 0.5 });
  
  gsap.utils.toArray(".feature-box").forEach((box, index) => {
      gsap.from(box, {
          scrollTrigger: {
              trigger: box,
              start: "top 80%",
              toggleActions: "play none none none"
          },
          opacity: 0,
          y: 50,
          duration: 1,
          delay: index * 0.2
      });
  });
  
  gsap.to(".testimonial", {
      opacity: 1,
      x: 0,
      duration: 1,
      scrollTrigger: {
          trigger: ".testimonials",
          start: "top 85%",
          toggleActions: "play none none none"
      }
  });

  // Adding animated search symbols in the background
  for (let i = 0; i < 10; i++) {
      let symbol = document.createElement("div");
      symbol.classList.add("search-symbol");
      document.body.appendChild(symbol);

      gsap.fromTo(symbol, {
          opacity: 0,
          scale: 0.5,
          x: Math.random() * window.innerWidth,
          y: Math.random() * window.innerHeight
      }, {
          opacity: 1,
          scale: 1.2,
          duration: 2,
          repeat: -1,
          yoyo: true,
          ease: "power1.inOut",
          delay: Math.random() * 2
      });
  }
});

// CSS styles for search symbols
const style = document.createElement("style");
style.innerHTML = `
  .search-symbol {
      position: absolute;
      width: 30px;
      height: 30px;
      background: url('search-icon.png') no-repeat center center;
      background-size: contain;
      opacity: 0.3;
      pointer-events: none;
  }
`;
document.head.appendChild(style);
document.addEventListener("DOMContentLoaded", function () {
  gsap.utils.toArray(".search-icon").forEach(icon => {
      gsap.fromTo(icon, 
          {
              opacity: 0, 
              x: gsap.utils.random(-300, 300), 
              y: gsap.utils.random(-300, 300), 
              scale: gsap.utils.random(0.5, 1.5),
              rotation: gsap.utils.random(-45, 45)
          }, 
          {
              opacity: 1,
              x: gsap.utils.random(-100, 100),
              y: gsap.utils.random(-100, 100),
              scale: gsap.utils.random(0.8, 1.2),
              rotation: gsap.utils.random(-20, 20),
              duration: 3,
              repeat: -1,
              yoyo: true,
              ease: "power2.inOut"
          }
      );
  });
});
document.addEventListener("DOMContentLoaded", () => {
  const container = document.querySelector(".background-container");
  
  function createIcon() {
      const icon = document.createElement("img");
      icon.src = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='black' width='30px' height='30px'%3E%3Cpath d='M15.5 14h-.79l-.28-.27c1.19-1.39 1.9-3.19 1.9-5.15 0-4.42-3.58-8-8-8S0 4.16 0 8.58s3.58 8 8 8c1.96 0 3.76-.71 5.15-1.9l.27.28v.79l6 5.99L21.49 20l-5.99-6zm-7.5 0C5.02 14 3 11.98 3 9.5S5.02 5 7.5 5 12 7.02 12 9.5 9.98 14 7.5 14z'/%3E%3C/svg%3E";
      icon.classList.add("search-icon");
      icon.style.left = `${Math.random() * window.innerWidth}px`;
      icon.style.top = `${Math.random() * window.innerHeight}px`;
      
      container.appendChild(icon);
      
      setTimeout(() => {
          icon.style.opacity = 1;
      }, 100);
      
      setTimeout(() => {
          icon.style.opacity = 0;
          setTimeout(() => {
              icon.remove();
          }, 500);
      }, 4500);
  }
  
  setInterval(createIcon, 1000);
});
