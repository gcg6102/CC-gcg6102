let handPose;
let video;
let hands = [];
//all the variables for hand poses, sizes of boxes, drag and drop, mosaic painting
let userImg = null;
let drawBuffer;
let brushSize = 40; // custom brush size 
let lastPaintX = -1;
let lastPaintY = -1;

// screenshot toggle, draw mosaic or screenshot
let subMode = 'SCREENSHOT';
let boxX = 275;
let boxY = 220;
let boxW = 250;
let boxH = 200;
let isDraggingBox = false;
let isResizingBox = false;
let dragOffsetX = 0;
let dragOffsetY = 0;

// quiz States are start, start the countdown, quiz, countdown, screenshot mode, result
let state = 'START';
let currentQuestion = 0;
let weirdnessScore = 0;
let lastPointsChanged = 0;

let countdownTimer = 0;
let countdownDuration = 5000;
let feedbackMessage = "";

let lastGestureTime = 0;
let gestureHoldStart = 0;
let activeGestureType = "";

const mapperChannel = new BroadcastChannel("dress-weirder-mapper");
let projectorWindow = null;

// 5 Quiz Questions with 3 questions per section
//hidden quiz question points until the next screen
let questions = [
  {
    prompt: "Q1: What is a cute outfit?",
    options: [
      { text: "Black shirt & grey pants", score: -30 },
      { text: "Stripes & plaid pattern mix", score: 20 },
      { text: "Full furry costume", score: 30 }
    ]
  },
  {
    prompt: "Q2: Pick your dream hat:",
    options: [
      { text: "Simple grey beanie", score: -20 },
      { text: "Plushie Stuffed Animal Hat", score: 20 },
      { text: "Neon fedora", score: 30 }
    ]
  },
  {
    prompt: "Q3: What shoes are you wearing? If none, then pick what you'd be most likely to wear!",
    options: [
      { text: "White, Grey, or Black Sneakers", score: -20 },
      { text: "Shoes with Three Colors or More", score: 20 },
      { text: "Knee High converse or Knee High Boots", score: 30 }
    ]
  },
  {
    prompt: "Q4: Favorite accessory?",
    options: [
      { text: "Simple silver watch", score: -10 },
      { text: "Layered chunky necklaces", score: 20 },
      { text: "LED fairy light cape", score: 30 }
    ]
  },
  {
    prompt: "Q5: Your color philosophy:",
    options: [
      { text: "Slim and Sleek Neutrals", score: -30 },
      { text: "Staple color palette or color combo", score: 20 },
      { text: "Wear Color", score: 30 }
    ]
  },
   {
    prompt: "Q6: Who is your personal fashion icon?:",
    options: [
      { text: "Bella Hadid", score: -30 },
      { text: "Zendaya and Law Roach", score: 20 },
      { text: "Lady Gaga", score: 30 }
    ]
  },
     {
    prompt: "Q7: No, I really love how you dress... please tell me what you like the most?:",
    options: [
      { text: "Nothing is wrong with wearing black, white, grey, it goes with everything", score: -30 },
      { text: "A T-shirt and Jeans is my daily pick", score: -30 },
      { text: "I'm just a simple person and that is Okay", score: -100 }
    ]
  },
   {
    prompt: "Q8: Okay, so it nobody was watching... what would you wear?:",
    options: [
      { text: "That thing in your closet that your mom doesn't like but you think is cool, but you're too scared to wear it", score: 50 },
      { text: "That thing that might get you too much attention, but you think is really cool", score: 40 },
      { text: "That thing that everyone else would think is cool if I wore it", score: -30 }
    ]
  },
];

// p5.js v2 async setup (no preload needed!)
async function setup() {
  pixelDensity(1);
  let c = createCanvas(800, 600);

  // Drag and drop image listener on canvas
  c.drop(gotFile); // also allows users to drag and drop files, not just take screenshots

  // Persistent drawing canvas layer
  drawBuffer = createGraphics(800, 600);
  drawBuffer.pixelDensity(1);
  drawBuffer.imageMode(CENTER);

  // Set up live webcam feed
  video = createCapture(VIDEO, { flipped: true });
  video.size(800, 600);
  video.hide();

  // Load ml5.handPose model asynchronously
  handPose = await ml5.handPose({ maxHands: 1, flipped: true });
  handPose.detectStart(video, gotHands);
}

function gotFile(file) {
  if (file.type === 'image') {
    loadImage(file.data, (img) => {
      img.resize(200, 0);
      userImg = img;
    });
  }
}

function draw() {
  background(20);

  if (state === 'START') {
    drawStartScreen();
  } else if (state === 'START_COUNTDOWN') {
    drawStartCountdownScreen();
  } else if (state === 'QUIZ') {
    drawQuiz();
    if (hands.length > 0) {
      drawHandKeypoints(false); // Draw keypoints without painting mosaic
      checkHandGestures();      // checks ghestures when quiz is on
    }
  } else if (state === 'COUNTDOWN') {
    drawCountdownScreen();
  } else if (state === 'SCREENSHOT_MODE') {
    drawScreenshotModeScreen();
    if (subMode === 'SCREENSHOT') {
      drawCameraOutlineBox();
    }
    if (hands.length > 0) {
      drawHandKeypoints(subMode === 'DRAW'); // Paint mosaic trail only in drwaing mosaic mode 
      checkScreenshotModeGestures();
    } else {
      gestureHoldStart = 0;
      activeGestureType = "";
    }
  } else if (state === 'RESULT') {
    drawResultScreen();
  }
}

function drawStartScreen() {
  image(video, 0, 0, width, height);

  push();
  fill(0, 200);
  rect(0, 0, width, height);

  textAlign(CENTER, CENTER);
  textFont('Bitcount Grid Single');
  fill("cyan");
  textSize(32);
  text("HOW DO YOU DRESS QUIZ?", width / 2, height / 2 - 80); //decption in the orginal name 

  fill(255);
  textSize(14);
  text("Press [P] to open Projector Window", width / 2, height / 2 + 15);

  // the start button will be magenta
  fill("magenta"); 
  rectMode(CENTER);
  rect(width / 2, height / 2 + 70, 220, 50, 10);

  fill(0);
  textSize(20); 
  text("START QUIZ", width / 2, height / 2 + 70);
  pop();
}

function drawStartCountdownScreen() {
  image(video, 0, 0, width, height);
  image(drawBuffer, 0, 0);

  startQuiz(); //calls the start the quiz function once the counting screen comes uo 

  let elapsed = millis() - countdownTimer;
  let remainingSeconds = ceil((countdownDuration - elapsed) / 1000);

  push();
  fill(0, 200);
  rect(0, height / 2 - 90, width, 180);

  fill(0, 255, 150);
  textAlign(CENTER, CENTER);
  textSize(24);
  text("GET READY!", width / 2, height / 2 - 45); //preparing user for the quiz

  fill(255);
  textSize(17);
  text("Keep hands out of frame until ready, then make gestures 1, 2, 3!", width / 2, height / 2 - 5); //instructions to allow gesture control to be specific to the quiz also allows users to play without instruction

  fill(255, 255, 0);
  textSize(20);
  text("Starting in " + remainingSeconds + "...", width / 2, height / 2 + 45);
  pop();

  if (elapsed >= countdownDuration) {
    lastGestureTime = millis();
    state = 'QUIZ'; //then the screen state goes to the quiz state once the countdown has stopped
  }
}

// 'Bitcount Grid Single' font from Google Fonts
function startQuiz() {
  push();
  textFont('Bitcount Grid Single'); //when the state is for quiz
  textAlign(LEFT, TOP);
  textSize(22);
  stroke(2);

  fill("cyan");
  text("HOW DO YOU DRESS QUIZ?", 10, 25); //decptive mame again for the quiz

  if (state === 'QUIZ') {
    fill(0, 255, 150);
    text("Quiz Mode: Use Gestures 1, 2, 3 or Keys 1, 2, 3", 10, 55);
  } else if (state === 'SCREENSHOT_MODE') { //for the screenshot mode user gets isntructions where they can screenshot different parts of their envrionment, but also can resize the screenshot box
    fill(255, 255, 0); 
    if (subMode === 'SCREENSHOT') {
      text("Screenshot Mode: Drag & Resize Outline Box", 10, 55);
    } else {
      text("Draw Mode: Brush Size " + brushSize + "px (UP/DOWN arrows)", 10, 55); //otherwise, the state will be in the drawing mosaic mode in which the brush (size of the photos, can be altered) these can be switched between
    }
  } else if (state === 'COUNTDOWN' || state === 'START_COUNTDOWN') {
    fill(0, 200, 255);
    text("Loading next question...", 10, 55); 
  }
  pop();
}

// this is the movable, clickable, and resizable screenshot camera box
function drawCameraOutlineBox() {
  push();
  rectMode(CORNER);

  // Outer camera viewfinder outline
  noFill();
  stroke(0, 200, 180);
  strokeWeight(3);
  rect(boxX, boxY, boxW, boxH);

  // Corner viewfinder ticks
  stroke(255, 165, 0);
  strokeWeight(4);
  line(boxX, boxY, boxX + 20, boxY);
  line(boxX, boxY, boxX, boxY + 20);
  line(boxX + boxW, boxY, boxX + boxW - 20, boxY);
  line(boxX + boxW, boxY, boxX + boxW, boxY + 20);
  line(boxX, boxY + boxH, boxX + 20, boxY + boxH);
  line(boxX, boxY + boxH, boxX, boxY + boxH - 20);

  // Bottom-right resize handle
  fill(255, 165, 0);
  noStroke();
  rect(boxX + boxW - 18, boxY + boxH - 18, 18, 18);

  // Top label + clickable CAPTURE button attached to box
  fill(0, 200);
  rect(boxX, boxY - 28, 110, 24, 4);
  fill(0, 200, 180);
  textSize(13);
  textAlign(CENTER, CENTER);
  text("CAPTURE [S]", boxX + 55, boxY - 16);  //you can alter this with the buttons, however it is a bit mixed in it's ability to click vs. ability to read gestures, it would be better to have access to the mosaic and screenshot via gestures
  pop();
}

function captureOutlineBox() {
  let cleanX = constrain(floor(boxX), 0, width - 10);
  let cleanY = constrain(floor(boxY), 0, height - 10);
  let cleanW = constrain(floor(boxW), 10, width - cleanX);
  let cleanH = constrain(floor(boxH), 10, height - cleanY);

  let snap = video.get(cleanX, cleanY, cleanW, cleanH);
  snap.resize(200, 0);
  userImg = snap;
  drawBuffer.image(snap, cleanX + cleanW / 2, cleanY + cleanH / 2, cleanW, cleanH);
  lastPaintX = -1;
  lastPaintY = -1;
}

function sendCompilationToProjector() {
  let compilation = createGraphics(360, 360);
  compilation.pixelDensity(1);
  compilation.background(0);
  compilation.image(drawBuffer, 0, 0, 360, 360);

  let dataURL = compilation.elt.toDataURL("image/png");
  compilation.remove();

  try {
    localStorage.setItem("dress_weirder_latest_mosaic", dataURL);
    localStorage.setItem("dress_weirder_latest_score", String(weirdnessScore));
  } catch (e) {}

  mapperChannel.postMessage({
    type: "FINAL_DRESS_FORM",
    image: dataURL,
    score: weirdnessScore
  });
}

function getVibeStatus() {
  if (weirdnessScore < 100) {
    return "Vibe-O-Meter: Not liking the vibes...";
  } else if (weirdnessScore <= 150) {
    return "Vibe-O-Meter: You're okay ig";
  } else {
    return "Vibe-O-Meter: Yassss fantabulous vibes!";
  }
}


function drawQuiz() {
  image(video, 0, 0, width, height);
  image(drawBuffer, 0, 0);

  startQuiz();

  let q = questions[currentQuestion];

  push();
  fill(255);
  textAlign(LEFT, TOP);
  stroke(0);
  textSize(22);
  text(q.prompt, 40, 110);

  // Array index brackets fix undefined text!
  textSize(17);
  fill(255, 255, 0);
  text("Gesture Number 1: " + q.options[0].text, 40, 170, 720);

  fill(0, 255, 255);
  text("Gesture for Number 2: " + q.options[1].text, 40, 230, 720);

  fill(255, 0, 255);
  text("Gesture for Number 3: " + q.options[2].text, 40, 290, 720);
  pop();
//gesture options as keypoints I made 

  push();
  fill(0, 180);
  rect(0, height - 70, width, 70);
  fill(255);
  textAlign(CENTER, CENTER);
  textSize(16);
  text("Question " + (currentQuestion + 1) + " of " + questions.length + " | " + getVibeStatus(), width / 2, height - 40);
  text("Keep hands out of frame until ready, then make gestures 1, 2, 3!", width / 2, height - 18); //instructions between each question session
  pop();
}

// five seconds for countigndown between each series of questions and after the drawing session
function drawCountdownScreen() {
  image(video, 0, 0, width, height);
  image(drawBuffer, 0, 0);

  startQuiz();

  let elapsed = millis() - countdownTimer;
  let remainingSeconds = ceil((countdownDuration - elapsed) / 1000);

  push();
  fill(0, 200);
  rect(0, height / 2 - 90, width, 180);

  fill(0, 255, 150);
  textAlign(CENTER, CENTER);
  textSize(26);
  text(feedbackMessage, width / 2, height / 2 - 40); //feedback message as it pertains to the gestures I previously made

  fill(255);
  textSize(16);
  text("Keep hands out of frame until ready, then make gestures 1, 2, 3!", width / 2, height / 2);

  fill(255, 255, 0);
  textSize(20);
  text("Next question in " + remainingSeconds + "...", width / 2, height / 2 + 45);
  pop();

  // Automatically advance when 5 seconds pass
  if (elapsed >= countdownDuration) {
    advanceQuestion();
  }
}

// Challenge screen when choice is not weird enough
function drawScreenshotModeScreen() {
  image(video, 0, 0, width, height);
  image(drawBuffer, 0, 0);

  startQuiz();

  push();
  fill(0, 200);
  rect(0, 92, width, 118);

  fill(255, 100, 100);
  textAlign(CENTER, TOP);
  textSize(21);
  text("TOO BORING! (" + lastPointsChanged + " pts) — SCREENSHOT MODE!", width / 2, 100);

  fill(0, 255, 150);
  textAlign(LEFT, TOP);
  textSize(13);
  text("KEY BUTTONS:  [T] Toggle Screenshot / Draw    |    [S] Capture    |    [SPACE] Done", 25, 130);

  fill(255);
  textSize(14);
  if (subMode === 'SCREENSHOT') {
    //instructuions to toggle using ahnd gestures, since it was too sensitive when there was no gap between the states
    text("GESTURE CONTROLS: Hold 1s with Gesture 1 (Middle+Thumb) to capture, Gesture 2 (Ring+Thumb) to finish, or Gesture 3 (Pinky+Thumb) to toggle Draw.", 25, 156, width - 50);
  } else {
    text("GESTURE CONTROLS: Move index finger to paint, hold 1s with Gesture 2 (Ring+Thumb) to finish, or Gesture 3 (Pinky+Thumb) to toggle Screenshot.", 25, 156, width - 50);
  }

  // for the keyboard clickable options so the quiz can still move along
  rectMode(CORNER);
  fill(subMode === 'SCREENSHOT' ? color(0, 255, 150) : color(255, 0, 255));
  rect(width - 210, 20, 195, 36, 8);
  fill(0);
  textAlign(CENTER, CENTER);
  textSize(14);
  text("MODE: " + subMode + " [T]", width - 112, 38);

  if (gestureHoldStart > 0) {
    let holdProgress = constrain((millis() - gestureHoldStart) / 1000, 0, 1);
    fill(30, 220);
    rect(width - 210, 62, 195, 22, 6);
    fill(255, 255, 0);
    rect(width - 210, 62, 195 * holdProgress, 22, 6);
    fill(255);
    textSize(11);
    text(activeGestureType === "DONE" ? "HOLD STILL FOR 1s TO FINISH" : "HOLD STILL FOR 1s TO TOGGLE", width - 112, 73);
  }
  pop();

  //shows the screencapture that you will be drawing the mosaic with in the corner of the screen
  if (userImg && userImg.width > 0) { //if the image 
    push();
    stroke(0, 255, 150);
    strokeWeight(2);
    image(userImg, width - 85, 225, 65, 65); //places another version of the image that is greater than 0 meaning there is a screenshot available
    noFill();
    rect(width - 85, 225, 65, 65);
    pop();
  }
}

// mosaic drawing tracks your 
function drawHandKeypoints(enableMosaic) {
  if (hands.length > 0 && hands[0]) {
    let hand = hands[0];

    let finger1X = hand.index_finger_tip ? hand.index_finger_tip.x : 0;
    let finger1Y = hand.index_finger_tip ? hand.index_finger_tip.y : 0;
    let finger2X = hand.index_finger_dip ? hand.index_finger_dip.x : 0;
    let finger2Y = hand.index_finger_dip ? hand.index_finger_dip.y : 0;
    let finger3X = hand.index_finger_pip ? hand.index_finger_pip.x : 0;
    let finger3Y = hand.index_finger_pip ? hand.index_finger_pip.y : 0;
    let finger4X = hand.index_finger_mcp ? hand.index_finger_mcp.x : 0;
    let finger4Y = hand.index_finger_mcp ? hand.index_finger_mcp.y : 0;

    if (enableMosaic && userImg && userImg.width > 0 && frameCount % 3 === 0) {
      if (dist(finger1X, finger1Y, lastPaintX, lastPaintY) > 10) {
        drawBuffer.image(userImg, finger1X, finger1Y, brushSize, brushSize);
        lastPaintX = finger1X;
        lastPaintY = finger1Y;
      }
    }

    let finger5X = hand.middle_finger_tip ? hand.middle_finger_tip.x : 0;
    let finger5Y = hand.middle_finger_tip ? hand.middle_finger_tip.y : 0;
    let finger6X = hand.middle_finger_dip ? hand.middle_finger_dip.x : 0;
    let finger6Y = hand.middle_finger_dip ? hand.middle_finger_dip.y : 0;
    let finger7X = hand.middle_finger_pip ? hand.middle_finger_pip.x : 0;
    let finger7Y = hand.middle_finger_pip ? hand.middle_finger_pip.y : 0;
    let finger8X = hand.middle_finger_mcp ? hand.middle_finger_mcp.x : 0;
    let finger8Y = hand.middle_finger_mcp ? hand.middle_finger_mcp.y : 0;

    let finger9X = hand.ring_finger_tip ? hand.ring_finger_tip.x : 0;
    let finger9Y = hand.ring_finger_tip ? hand.ring_finger_tip.y : 0;
    let finger10X = hand.ring_finger_dip ? hand.ring_finger_dip.x : 0;
    let finger10Y = hand.ring_finger_dip ? hand.ring_finger_dip.y : 0;
    let finger11X = hand.ring_finger_pip ? hand.ring_finger_pip.x : 0;
    let finger11Y = hand.ring_finger_pip ? hand.ring_finger_pip.y : 0;
    let finger12X = hand.ring_finger_mcp ? hand.ring_finger_mcp.x : 0;
    let finger12Y = hand.ring_finger_mcp ? hand.ring_finger_mcp.y : 0;

    let pinkyX1 = hand.pinky_finger_tip ? hand.pinky_finger_tip.x : (hand.pinky_tip ? hand.pinky_tip.x : 0);
    let pinkyY1 = hand.pinky_finger_tip ? hand.pinky_finger_tip.y : (hand.pinky_tip ? hand.pinky_tip.y : 0);
    let pinkyX2 = hand.pinky_finger_dip ? hand.pinky_finger_dip.x : 0;
    let pinkyY2 = hand.pinky_finger_dip ? hand.pinky_finger_dip.y : 0;

    let thumbX1 = hand.thumb_tip ? hand.thumb_tip.x : 0;
    let thumbY1 = hand.thumb_tip ? hand.thumb_tip.y : 0;
    let thumbX2 = hand.thumb_ip ? hand.thumb_ip.x : thumbX1;
    let thumbY2 = hand.thumb_ip ? hand.thumb_ip.y : thumbY1;

    push();
    noStroke();
    fill(0, 255, 255); circle(finger1X, finger1Y, 14);
    fill(0, 220, 220); circle(finger2X, finger2Y, 12);  
    fill(0, 190, 190); circle(finger3X, finger3Y, 12);  
    fill(0, 160, 160); circle(finger4X, finger4Y, 12);

    fill(255, 255, 0); circle(finger5X, finger5Y, 14);
    fill(220, 220, 0); circle(finger6X, finger6Y, 12);  
    fill(190, 190, 0); circle(finger7X, finger7Y, 12);  
    fill(160, 160, 0); circle(finger8X, finger8Y, 12);

    fill(0, 255, 150); circle(finger9X, finger9Y, 14);
    fill(0, 220, 130); circle(finger10X, finger10Y, 12);  
    fill(0, 190, 110); circle(finger11X, finger11Y, 12);  
    fill(0, 160, 90);  circle(finger12X, finger12Y, 12);

    fill(255, 0, 255); circle(pinkyX1, pinkyY1, 14);
    fill(210, 0, 210); circle(pinkyX2, pinkyY2, 12);
    fill(255, 255, 255); circle(thumbX1, thumbY1, 16);
    fill(220, 220, 220); circle(thumbX2, thumbY2, 14);
    pop();
  }
}

// Checks the gesture distances to identity them
function checkHandGestures() {
  if (millis() - lastGestureTime < 1200) return;

  if (hands.length > 0 && hands[0]) {
    let hand = hands[0];

    let middleFingerX = hand.middle_finger_tip ? hand.middle_finger_tip.x : 0;
    let middleFingerY = hand.middle_finger_tip ? hand.middle_finger_tip.y : 0;

    let ringX1 = hand.ring_finger_pip ? hand.ring_finger_pip.x : 0;
    let ringY1 = hand.ring_finger_pip ? hand.ring_finger_pip.y : 0;

    let pinkyX1 = hand.pinky_finger_tip ? hand.pinky_finger_tip.x : (hand.pinky_tip ? hand.pinky_tip.x : 0);
    let pinkyY1 = hand.pinky_finger_tip ? hand.pinky_finger_tip.y : (hand.pinky_tip ? hand.pinky_tip.y : 0);
    let pinkyX2 = hand.pinky_finger_dip ? hand.pinky_finger_dip.x : 0;
    let pinkyY2 = hand.pinky_finger_dip ? hand.pinky_finger_dip.y : 0;

    let thumbX1 = hand.thumb_tip ? hand.thumb_tip.x : 0;
    let thumbY1 = hand.thumb_tip ? hand.thumb_tip.y : 0;

    if (dist(middleFingerX, middleFingerY, thumbX1, thumbY1) < 35) {
      selectAnswer(0);
    } else if (dist(ringX1, ringY1, thumbX1, thumbY1) < 35) {
      selectAnswer(1);
    } else if (dist(thumbX1, thumbY1, pinkyX1, pinkyY1) < 35 || dist(thumbX1, thumbY1, pinkyX2, pinkyY2) < 35) {
      selectAnswer(2);
    }
  }
}

function checkScreenshotModeGestures() {
  if (millis() - lastGestureTime < 2200) {
    gestureHoldStart = 0;
    activeGestureType = "";
    return;
  }

  if (hands.length > 0 && hands[0]) {
    let hand = hands[0];

    let middleFingerX = hand.middle_finger_tip ? hand.middle_finger_tip.x : 0;
    let middleFingerY = hand.middle_finger_tip ? hand.middle_finger_tip.y : 0;

    let ringX1 = hand.ring_finger_pip ? hand.ring_finger_pip.x : 0;
    let ringY1 = hand.ring_finger_pip ? hand.ring_finger_pip.y : 0;

    let pinkyX1 = hand.pinky_finger_tip ? hand.pinky_finger_tip.x : (hand.pinky_tip ? hand.pinky_tip.x : 0);
    let pinkyY1 = hand.pinky_finger_tip ? hand.pinky_finger_tip.y : (hand.pinky_tip ? hand.pinky_tip.y : 0);
    let pinkyX2 = hand.pinky_finger_dip ? hand.pinky_finger_dip.x : 0;
    let pinkyY2 = hand.pinky_finger_dip ? hand.pinky_finger_dip.y : 0;

    let thumbX1 = hand.thumb_tip ? hand.thumb_tip.x : 0;
    let thumbY1 = hand.thumb_tip ? hand.thumb_tip.y : 0;

    let detectedGesture = "";
    if (subMode === 'SCREENSHOT' && dist(middleFingerX, middleFingerY, thumbX1, thumbY1) < 28) {
      detectedGesture = "CAPTURE";
    } else if (dist(ringX1, ringY1, thumbX1, thumbY1) < 28) {
      detectedGesture = "DONE";
    } else if (dist(thumbX1, thumbY1, pinkyX1, pinkyY1) < 28 || dist(thumbX1, thumbY1, pinkyX2, pinkyY2) < 28) {
      detectedGesture = "TOGGLE";
    }

    if (detectedGesture !== "") {
      if (activeGestureType !== detectedGesture) {
        activeGestureType = detectedGesture;
        gestureHoldStart = millis();
      } else if (millis() - gestureHoldStart >= 1000) {
        if (detectedGesture === "CAPTURE") {
          captureOutlineBox();
          subMode = 'DRAW';
        } else if (detectedGesture === "DONE") {
          feedbackMessage = "SCREENSHOT COMPLETE! MOVING ON...";
          countdownTimer = millis();
          state = 'COUNTDOWN';
        } else if (detectedGesture === "TOGGLE") {
          subMode = (subMode === 'SCREENSHOT') ? 'DRAW' : 'SCREENSHOT';
        }
        lastGestureTime = millis();
        gestureHoldStart = 0;
        activeGestureType = "";
      }
    } else {
      gestureHoldStart = 0;
      activeGestureType = "";
    }
  }
}

// 
function selectAnswer(optionIndex) {
  let selectedScore = questions[currentQuestion].options[optionIndex].score;
  lastPointsChanged = selectedScore;
  weirdnessScore += selectedScore;
  lastGestureTime = millis();

  if (selectedScore < 20) {
    lastPaintX = -1;
    lastPaintY = -1;
    subMode = 'SCREENSHOT';
    state = 'SCREENSHOT_MODE';
  } else {
    feedbackMessage = "GREAT WEIRD CHOICE! (+ " + selectedScore + " pts)";
    countdownTimer = millis();
    state = 'COUNTDOWN';
  }
}

function advanceQuestion() {
  currentQuestion++;
  if (currentQuestion >= questions.length) {
    state = 'RESULT';
    if (handPose) {
      handPose.detectStop();
    }
    setTimeout(sendCompilationToProjector, 50);
  } else {
    lastGestureTime = millis();
    state = 'QUIZ';
  }
}

function drawResultScreen() {
  image(video, 0, 0, width, height);
  image(drawBuffer, 0, 0);

  push();
  fill(0, 190);
  rect(0, height / 2 - 115, width, 240);

  textAlign(CENTER, CENTER);
  textSize(28);

  let vibeColor;
  let vibeHeadline;
  let vibePhrase;

  if (weirdnessScore < 100) {
    vibeColor = color(255, 50, 100);
    vibeHeadline = "TOO BORING! DRESS WEIRDER!";
    vibePhrase = "Vibe-O-Meter: Not liking ur vibe"; //at the end if your weirdness scoree is less than 100, we don't like your vibes
  } else if (weirdnessScore <= 150) {
    vibeColor = color(255, 255, 0); 
    vibeHeadline = "ALMOST WEIRD ENOUGH!"; //at the end if your weirdenss score is 150  or less we kinda like it i guess
    vibePhrase = "Vibe-O-Meter: ur okay i guess";
  } else {
    vibeColor = color(0, 255, 150);
    vibeHeadline = "WEIRD ENOUGH! OUTFIT APPROVED!"; //if it's over 150 or over 200, then we like your vibe the mostest
    vibePhrase = "Vibe-O-Meter: yassss fantabulous vibes!";
  }

  fill(vibeColor);
  text(vibeHeadline, width / 2, height / 2 - 75);
  textSize(22);
  text(vibePhrase, width / 2, height / 2 - 35);

  let meterW = 360;
  let meterH = 18;
  let meterX = width / 2 - meterW / 2;
  let meterY = height / 2 - 2;
  let normalizedScore = constrain(map(weirdnessScore, -300, 250, 0, 1), 0, 1);

  rectMode(CORNER);
  fill(60);
  noStroke();
  rect(meterX, meterY, meterW, meterH, 9);

  fill(vibeColor);
  rect(meterX, meterY, meterW * normalizedScore, meterH, 9);

  fill(255);
  textAlign(CENTER, CENTER);
  textSize(20);
  text("Final Weirdness Score: " + weirdnessScore, width / 2, height / 2 + 45);
  textSize(16);
  text("[P] Open Projector  |  [S] Send Mosaic & Flow  |  [D] Download Mosaic PNG", width / 2, height / 2 + 85);
  pop();
}

function gotHands(results) {
  hands = results;
}

// mouse clicking to go bewtween each of the modes
function mousePressed() {
  if (state === 'START') {
    if (mouseX > width / 2 - 110 && mouseX < width / 2 + 110 &&
        mouseY > height / 2 + 45 && mouseY < height / 2 + 95) {
      countdownTimer = millis();
      state = 'START_COUNTDOWN';
    }
  } else if (state === 'SCREENSHOT_MODE') {
    // Check Mode Toggle button click
    if (mouseX > width - 210 && mouseX < width - 15 &&
        mouseY > 20 && mouseY < 56) {
      subMode = (subMode === 'SCREENSHOT') ? 'DRAW' : 'SCREENSHOT';
      return;
    }

    if (subMode === 'SCREENSHOT') {
      // Check CAPTURE [S] label click
      if (mouseX > boxX && mouseX < boxX + 110 &&
          mouseY > boxY - 28 && mouseY < boxY - 4) {
        captureOutlineBox();
        subMode = 'DRAW';
        return;
      }

      //bottom corners of the screenshotting to resize the box, works with the key though, if you generally change your distance from the box as it is orginally set, it still can work handsfree
      if (mouseX > boxX + boxW - 22 && mouseX < boxX + boxW + 6 &&
          mouseY > boxY + boxH - 22 && mouseY < boxY + boxH + 6) {
        isResizingBox = true;
        return;
      }

     
      if (mouseX > boxX && mouseX < boxX + boxW &&
          mouseY > boxY && mouseY < boxY + boxH) {
        isDraggingBox = true;
        dragOffsetX = mouseX - boxX;
        dragOffsetY = mouseY - boxY;
      }
    }
  }
}
//mouse controls for the quiz start, restart, toggle, screenshotbox

function mouseDragged() {
  if (state === 'SCREENSHOT_MODE' && subMode === 'SCREENSHOT') {
    if (isResizingBox) {
      boxW = constrain(mouseX - boxX, 40, width - boxX);
      boxH = constrain(mouseY - boxY, 40, height - boxY);
    } else if (isDraggingBox) {
      boxX = constrain(mouseX - dragOffsetX, 0, width - boxW);
      boxY = constrain(mouseY - dragOffsetY, 30, height - boxH);
    }
  }
}

function mouseReleased() {
  isDraggingBox = false;
  isResizingBox = false;
}

// Keyboard controls per state
function keyPressed() {
  if (key === 'p' || key === 'P') {
    if (!projectorWindow || projectorWindow.closed) {
      projectorWindow = window.open("projector.html", "DressWeirderProjector", "width=1280,height=720");
    }
    if (state === 'RESULT') {
      sendCompilationToProjector();
    }
  }

  if (state === 'START') {
    if (key === ' ' || keyCode === ENTER) {
      countdownTimer = millis();
      state = 'START_COUNTDOWN';
    }
  } else if (state === 'QUIZ') {
    if (key === '1') selectAnswer(0);
    if (key === '2') selectAnswer(1);
    if (key === '3') selectAnswer(2);
  } else if (state === 'SCREENSHOT_MODE') {
    if (key === 't' || key === 'T') {
      subMode = (subMode === 'SCREENSHOT') ? 'DRAW' : 'SCREENSHOT';
    }
    if ((key === 's' || key === 'S') && subMode === 'SCREENSHOT') {
      captureOutlineBox();
      subMode = 'DRAW';
    }
    if (key === ' ') {
      feedbackMessage = "SCREENSHOT COMPLETE! MOVING ON...";
      countdownTimer = millis();
      state = 'COUNTDOWN';
    }

    if (keyCode === UP_ARROW) {
      brushSize = min(brushSize + 10, 200);
    } else if (keyCode === DOWN_ARROW) {
      brushSize = max(brushSize - 10, 10);
    }
  } else if (state === 'RESULT') {
    if (key === 's' || key === 'S') {
      sendCompilationToProjector();
    }
    if (key === 'd' || key === 'D') {
      save(drawBuffer, 'dress_weirder_mosaic.png');
    }
  }
}

/*
let handPose;
let video;
let hands = [];
//all the variables for hand poses, sizes of boxes, drag and drop, mosaic painting
let userImg = null;
let drawBuffer;
let brushSize = 40; // custom brush size 
let lastPaintX = -1;
let lastPaintY = -1;

// screenshot toggle, draw mosaic or screenshot
let subMode = 'SCREENSHOT';
let boxX = 275;
let boxY = 220;
let boxW = 250;
let boxH = 200;
let isDraggingBox = false;
let isResizingBox = false;
let dragOffsetX = 0;
let dragOffsetY = 0;

// quiz States are start, start the countdown, quiz, countdown, screenshot mode, result
let state = 'START';
let currentQuestion = 0;
let weirdnessScore = 0;
let lastPointsChanged = 0;

let countdownTimer = 0;
let countdownDuration = 5000;
let feedbackMessage = "";

let lastGestureTime = 0;
let gestureHoldStart = 0;
let activeGestureType = "";

// 5 Quiz Questions with 3 questions per section
//hidden quiz question points until the next screen
let questions = [
  {
    prompt: "Q1: What is a cute outfit?",
    options: [
      { text: "Black shirt & grey pants", score: -30 },
      { text: "Stripes & plaid pattern mix", score: 20 },
      { text: "Full furry costume", score: 30 }
    ]
  },
  {
    prompt: "Q2: Pick your dream hat:",
    options: [
      { text: "Simple grey beanie", score: -20 },
      { text: "Plushie Stuffed Animal Hat", score: 20 },
      { text: "Neon fedora", score: 30 }
    ]
  },
  {
    prompt: "Q3: What shoes are you wearing? If none, then pick what you'd be most likely to wear!",
    options: [
      { text: "White, Grey, or Black Sneakers", score: -20 },
      { text: "Shoes with Three Colors or More", score: 20 },
      { text: "Knee High converse or Knee High Boots", score: 30 }
    ]
  },
  {
    prompt: "Q4: Favorite accessory?",
    options: [
      { text: "Simple silver watch", score: -10 },
      { text: "Layered chunky necklaces", score: 20 },
      { text: "LED fairy light cape", score: 30 }
    ]
  },
  {
    prompt: "Q5: Your color philosophy:",
    options: [
      { text: "Slim and Sleek Neutrals", score: -30 },
      { text: "Staple color palette or color combo", score: 20 },
      { text: "Wear Color", score: 30 }
    ]
  },
   {
    prompt: "Q6: Who is your personal fashion icon?:",
    options: [
      { text: "Bella Hadid", score: -30 },
      { text: "Zendaya and Law Roach", score: 20 },
      { text: "Lady Gaga", score: 30 }
    ]
  },
     {
    prompt: "Q7: No, I really love how you dress... please tell me what you like the most?:",
    options: [
      { text: "Nothing is wrong with wearing black, white, grey, it goes with everything", score: -30 },
      { text: "A T-shirt and Jeans is my daily pick", score: -30 },
      { text: "I'm just a simple person and that is Okay", score: -100 }
    ]
  },
   {
    prompt: "Q8: Okay, so it nobody was watching... what would you wear?:",
    options: [
      { text: "That thing in your closet that your mom doesn't like but you think is cool, but you're too scared to wear it", score: 50 },
      { text: "That thing that might get you too much attention, but you think is really cool", score: 40 },
      { text: "That thing that everyone else would think is cool if I wore it", score: -30 }
    ]
  },
];

// p5.js v2 async setup (no preload needed!)
async function setup() {
  let c = createCanvas(800, 600);

  // Drag and drop image listener on canvas
  c.drop(gotFile); // also allows users to drag and drop files, not just take screenshots

  // Persistent drawing canvas layer
  drawBuffer = createGraphics(800, 600);
  drawBuffer.imageMode(CENTER);

  // Set up live webcam feed
  video = createCapture(VIDEO, { flipped: true });
  video.size(800, 600);
  video.hide();

  // Load ml5.handPose model asynchronously
  handPose = await ml5.handPose({ maxHands: 1, flipped: true });
  handPose.detectStart(video, gotHands);
}

function gotFile(file) {
  if (file.type === 'image') {
    loadImage(file.data, (img) => {
      img.resize(200, 0);
      userImg = img;
    });
  }
}

function draw() {
  background(20);

  if (state === 'START') {
    drawStartScreen();
  } else if (state === 'START_COUNTDOWN') {
    drawStartCountdownScreen();
  } else if (state === 'QUIZ') {
    drawQuiz();
    if (hands.length > 0) {
      drawHandKeypoints(false); // Draw keypoints without painting mosaic
      checkHandGestures();      // checks ghestures when quiz is on
    }
  } else if (state === 'COUNTDOWN') {
    drawCountdownScreen();
  } else if (state === 'SCREENSHOT_MODE') {
    drawScreenshotModeScreen();
    if (subMode === 'SCREENSHOT') {
      drawCameraOutlineBox();
    }
    if (hands.length > 0) {
      drawHandKeypoints(subMode === 'DRAW'); // Paint mosaic trail only in drwaing mosaic mode 
      checkScreenshotModeGestures();
    } else {
      gestureHoldStart = 0;
      activeGestureType = "";
    }
  } else if (state === 'RESULT') {
    drawResultScreen();
  }
}

function drawStartScreen() {
  image(video, 0, 0, width, height);

  push();
  fill(0, 200);
  rect(0, 0, width, height);

  textAlign(CENTER, CENTER);
  textFont('Bitcount Grid Single');
  fill("cyan");
  textSize(32);
  text("HOW DO YOU DRESS QUIZ?", width / 2, height / 2 - 80); //decption in the orginal name 

  fill(255);
  textSize(18);
  //text("Are you weird enough?", width / 2, height / 2 - 20);
  textSize(14);
  //text("Use hand gestures to answer questions. Boring choices make you screenshot & draw!", width / 2, height / 2 + 10);

  // the start button will be magenta
  fill("magenta"); 
  rectMode(CENTER);
  rect(width / 2, height / 2 + 70, 220, 50, 10);

  fill(0);
  textSize(20); 
  text("START QUIZ", width / 2, height / 2 + 70);
  pop();
}

function drawStartCountdownScreen() {
  image(video, 0, 0, width, height);
  image(drawBuffer, 0, 0);

  startQuiz(); //calls the start the quiz function once the counting screen comes uo 

  let elapsed = millis() - countdownTimer;
  let remainingSeconds = ceil((countdownDuration - elapsed) / 1000);

  push();
  fill(0, 200);
  rect(0, height / 2 - 90, width, 180);

  fill(0, 255, 150);
  textAlign(CENTER, CENTER);
  textSize(24);
  text("GET READY!", width / 2, height / 2 - 45); //preparing user for the quiz

  fill(255);
  textSize(17);
  text("Keep hands out of frame until ready, then make gestures 1, 2, 3!", width / 2, height / 2 - 5); //instructions to allow gesture control to be specific to the quiz also allows users to play without instruction

  fill(255, 255, 0);
  textSize(20);
  text("Starting in " + remainingSeconds + "...", width / 2, height / 2 + 45);
  pop();

  if (elapsed >= countdownDuration) {
    lastGestureTime = millis();
    state = 'QUIZ'; //then the screen state goes to the quiz state once the countdown has stopped
  }
}

// 'Bitcount Grid Single' font from Google Fonts
function startQuiz() {
  push();
  textFont('Bitcount Grid Single'); //when the state is for quiz
  textAlign(LEFT, TOP);
  textSize(22);
  stroke(2);

  fill("cyan");
  text("HOW DO YOU DRESS QUIZ?", 10, 25); //decptive mame again for the quiz

  if (state === 'QUIZ') {
    fill(0, 255, 150);
    text("Quiz Mode: Use Gestures 1, 2, 3 or Keys 1, 2, 3", 10, 55);
  } else if (state === 'SCREENSHOT_MODE') { //for the screenshot mode user gets isntructions where they can screenshot different parts of their envrionment, but also can resize the screenshot box
    fill(255, 255, 0); 
    if (subMode === 'SCREENSHOT') {
      text("Screenshot Mode: Drag & Resize Outline Box", 10, 55);
    } else {
      text("Draw Mode: Brush Size " + brushSize + "px (UP/DOWN arrows)", 10, 55); //otherwise, the state will be in the drawing mosaic mode in which the brush (size of the photos, can be altered) these can be switched between
    }
  } else if (state === 'COUNTDOWN' || state === 'START_COUNTDOWN') {
    fill(0, 200, 255);
    text("Loading next question...", 10, 55); 
  }
  pop();
}

// this is the movable, clickable, and resizable screenshot camera box
function drawCameraOutlineBox() {
  push();
  rectMode(CORNER);

  // Outer camera viewfinder outline
  noFill();
  stroke(0, 200, 180);
  strokeWeight(3);
  rect(boxX, boxY, boxW, boxH);

  // Corner viewfinder ticks
  stroke(255, 165, 0);
  strokeWeight(4);
  line(boxX, boxY, boxX + 20, boxY);
  line(boxX, boxY, boxX, boxY + 20);
  line(boxX + boxW, boxY, boxX + boxW - 20, boxY);
  line(boxX + boxW, boxY, boxX + boxW, boxY + 20);
  line(boxX, boxY + boxH, boxX + 20, boxY + boxH);
  line(boxX, boxY + boxH, boxX, boxY + boxH - 20);

  // Bottom-right resize handle
  fill(255, 165, 0);
  noStroke();
  rect(boxX + boxW - 18, boxY + boxH - 18, 18, 18);

  // Top label + clickable CAPTURE button attached to box
  fill(0, 200);
  rect(boxX, boxY - 28, 110, 24, 4);
  fill(0, 200, 180);
  textSize(13);
  textAlign(CENTER, CENTER);
  text("CAPTURE [S]", boxX + 55, boxY - 16);  //you can alter this with the buttons, however it is a bit mixed in it's ability to click vs. ability to read gestures, it would be better to have access to the mosaic and screenshot via gestures
  pop();
}

function captureOutlineBox() {
  let cleanX = constrain(floor(boxX), 0, width - 10);
  let cleanY = constrain(floor(boxY), 0, height - 10);
  let cleanW = constrain(floor(boxW), 10, width - cleanX);
  let cleanH = constrain(floor(boxH), 10, height - cleanY);

  let snap = video.get(cleanX, cleanY, cleanW, cleanH);
  snap.resize(200, 0);
  userImg = snap;
  lastPaintX = -1;
  lastPaintY = -1;
}

function getVibeStatus() {
  if (weirdnessScore < 100) {
    return "Vibe-O-Meter: Not liking the vibes...";
  } else if (weirdnessScore <= 150) {
    return "Vibe-O-Meter: You're okay ig";
  } else {
    return "Vibe-O-Meter: Yassss fantabulous vibes!";
  }
}


function drawQuiz() {
  image(video, 0, 0, width, height);
  image(drawBuffer, 0, 0);

  startQuiz();

  let q = questions[currentQuestion];

  push();
  fill(255);
  textAlign(LEFT, TOP);
  stroke(0);
  textSize(22);
  text(q.prompt, 40, 110);

  // Array index brackets fix undefined text!
  textSize(17);
  fill(255, 255, 0);
  text("Gesture Number 1: " + q.options[0].text, 40, 170, 720);

  fill(0, 255, 255);
  text("Gesture for Number 2: " + q.options[1].text, 40, 230, 720);

  fill(255, 0, 255);
  text("Gesture for Number 3: " + q.options[2].text, 40, 290, 720);
  pop();
//gesture options as keypoints I made 

  push();
  fill(0, 180);
  rect(0, height - 70, width, 70);
  fill(255);
  textAlign(CENTER, CENTER);
  textSize(16);
  text("Question " + (currentQuestion + 1) + " of " + questions.length + " | " + getVibeStatus(), width / 2, height - 40);
  text("Keep hands out of frame until ready, then make gestures 1, 2, 3!", width / 2, height - 18); //instructions between each question session
  pop();
}

// five seconds for countigndown between each series of questions and after the drawing session
function drawCountdownScreen() {
  image(video, 0, 0, width, height);
  image(drawBuffer, 0, 0);

  startQuiz();

  let elapsed = millis() - countdownTimer;
  let remainingSeconds = ceil((countdownDuration - elapsed) / 1000);

  push();
  fill(0, 200);
  rect(0, height / 2 - 90, width, 180);

  fill(0, 255, 150);
  textAlign(CENTER, CENTER);
  textSize(26);
  text(feedbackMessage, width / 2, height / 2 - 40); //feedback message as it pertains to the gestures I previously made

  fill(255);
  textSize(16);
  text("Keep hands out of frame until ready, then make gestures 1, 2, 3!", width / 2, height / 2);

  fill(255, 255, 0);
  textSize(20);
  text("Next question in " + remainingSeconds + "...", width / 2, height / 2 + 45);
  pop();

  // Automatically advance when 5 seconds pass
  if (elapsed >= countdownDuration) {
    advanceQuestion();
  }
}

// Challenge screen when choice is not weird enough
function drawScreenshotModeScreen() {
  image(video, 0, 0, width, height);
  image(drawBuffer, 0, 0);

  startQuiz();

  push();
  fill(0, 200);
  rect(0, 92, width, 118);

  fill(255, 100, 100);
  textAlign(CENTER, TOP);
  textSize(21);
  text("TOO BORING! (" + lastPointsChanged + " pts) — SCREENSHOT MODE!", width / 2, 100);

  fill(0, 255, 150);
  textAlign(LEFT, TOP);
  textSize(13);
  text("KEY BUTTONS:  [T] Toggle Screenshot / Draw    |    [S] Capture    |    [C] Clear    |    [SPACE] Done", 25, 130);

  fill(255);
  textSize(14);
  if (subMode === 'SCREENSHOT') {
    //instructuions to toggle using ahnd gestures, since it was too sensitive when there was no gap between the states
    text("GESTURE CONTROLS: Hold 1s with Gesture 1 (Middle+Thumb) to capture, Gesture 2 (Ring+Thumb) to finish, or Gesture 3 (Pinky+Thumb) to toggle Draw.", 25, 156, width - 50);
  } else {
    text("GESTURE CONTROLS: Move index finger to paint, hold 1s with Gesture 2 (Ring+Thumb) to finish, or Gesture 3 (Pinky+Thumb) to toggle Screenshot.", 25, 156, width - 50);
  }

  // for the keyboard clickable options so the quiz can still move along
  rectMode(CORNER);
  fill(subMode === 'SCREENSHOT' ? color(0, 255, 150) : color(255, 0, 255));
  rect(width - 210, 20, 195, 36, 8);
  fill(0);
  textAlign(CENTER, CENTER);
  textSize(14);
  text("MODE: " + subMode + " [T]", width - 112, 38);

  if (gestureHoldStart > 0) {
    let holdProgress = constrain((millis() - gestureHoldStart) / 1000, 0, 1);
    fill(30, 220);
    rect(width - 210, 62, 195, 22, 6);
    fill(255, 255, 0);
    rect(width - 210, 62, 195 * holdProgress, 22, 6);
    fill(255);
    textSize(11);
    text(activeGestureType === "DONE" ? "HOLD STILL FOR 1s TO FINISH" : "HOLD STILL FOR 1s TO TOGGLE", width - 112, 73);
  }
  pop();

  //shows the screencapture that you will be drawing the mosaic with in the corner of the screen
  if (userImg && userImg.width > 0) { //if the image 
    push();
    stroke(0, 255, 150);
    strokeWeight(2);
    image(userImg, width - 85, 225, 65, 65); //places another version of the image that is greater than 0 meaning there is a screenshot available
    noFill();
    rect(width - 85, 225, 65, 65);
    pop();
  }
}

// mosaic drawing tracks your 
function drawHandKeypoints(enableMosaic) {
  if (hands.length > 0 && hands[0]) {
    let hand = hands[0];

    let finger1X = hand.index_finger_tip ? hand.index_finger_tip.x : 0;
    let finger1Y = hand.index_finger_tip ? hand.index_finger_tip.y : 0;
    let finger2X = hand.index_finger_dip ? hand.index_finger_dip.x : 0;
    let finger2Y = hand.index_finger_dip ? hand.index_finger_dip.y : 0;
    let finger3X = hand.index_finger_pip ? hand.index_finger_pip.x : 0;
    let finger3Y = hand.index_finger_pip ? hand.index_finger_pip.y : 0;
    let finger4X = hand.index_finger_mcp ? hand.index_finger_mcp.x : 0;
    let finger4Y = hand.index_finger_mcp ? hand.index_finger_mcp.y : 0;

    if (enableMosaic && userImg && userImg.width > 0 && frameCount % 2 === 0) {
      if (dist(finger1X, finger1Y, lastPaintX, lastPaintY) > 6) {
        drawBuffer.image(userImg, finger1X, finger1Y, brushSize, brushSize);
        lastPaintX = finger1X;
        lastPaintY = finger1Y;
      }
    }

    let finger5X = hand.middle_finger_tip ? hand.middle_finger_tip.x : 0;
    let finger5Y = hand.middle_finger_tip ? hand.middle_finger_tip.y : 0;
    let finger6X = hand.middle_finger_dip ? hand.middle_finger_dip.x : 0;
    let finger6Y = hand.middle_finger_dip ? hand.middle_finger_dip.y : 0;
    let finger7X = hand.middle_finger_pip ? hand.middle_finger_pip.x : 0;
    let finger7Y = hand.middle_finger_pip ? hand.middle_finger_pip.y : 0;
    let finger8X = hand.middle_finger_mcp ? hand.middle_finger_mcp.x : 0;
    let finger8Y = hand.middle_finger_mcp ? hand.middle_finger_mcp.y : 0;

    let finger9X = hand.ring_finger_tip ? hand.ring_finger_tip.x : 0;
    let finger9Y = hand.ring_finger_tip ? hand.ring_finger_tip.y : 0;
    let finger10X = hand.ring_finger_dip ? hand.ring_finger_dip.x : 0;
    let finger10Y = hand.ring_finger_dip ? hand.ring_finger_dip.y : 0;
    let finger11X = hand.ring_finger_pip ? hand.ring_finger_pip.x : 0;
    let finger11Y = hand.ring_finger_pip ? hand.ring_finger_pip.y : 0;
    let finger12X = hand.ring_finger_mcp ? hand.ring_finger_mcp.x : 0;
    let finger12Y = hand.ring_finger_mcp ? hand.ring_finger_mcp.y : 0;

    let pinkyX1 = hand.pinky_finger_tip ? hand.pinky_finger_tip.x : (hand.pinky_tip ? hand.pinky_tip.x : 0);
    let pinkyY1 = hand.pinky_finger_tip ? hand.pinky_finger_tip.y : (hand.pinky_tip ? hand.pinky_tip.y : 0);
    let pinkyX2 = hand.pinky_finger_dip ? hand.pinky_finger_dip.x : 0;
    let pinkyY2 = hand.pinky_finger_dip ? hand.pinky_finger_dip.y : 0;

    let thumbX1 = hand.thumb_tip ? hand.thumb_tip.x : 0;
    let thumbY1 = hand.thumb_tip ? hand.thumb_tip.y : 0;
    let thumbX2 = hand.thumb_ip ? hand.thumb_ip.x : thumbX1;
    let thumbY2 = hand.thumb_ip ? hand.thumb_ip.y : thumbY1;

    push();
    noStroke();
    fill(0, 255, 255); circle(finger1X, finger1Y, 14);
    fill(0, 220, 220); circle(finger2X, finger2Y, 12);  
    fill(0, 190, 190); circle(finger3X, finger3Y, 12);  
    fill(0, 160, 160); circle(finger4X, finger4Y, 12);

    fill(255, 255, 0); circle(finger5X, finger5Y, 14);
    fill(220, 220, 0); circle(finger6X, finger6Y, 12);  
    fill(190, 190, 0); circle(finger7X, finger7Y, 12);  
    fill(160, 160, 0); circle(finger8X, finger8Y, 12);

    fill(0, 255, 150); circle(finger9X, finger9Y, 14);
    fill(0, 220, 130); circle(finger10X, finger10Y, 12);  
    fill(0, 190, 110); circle(finger11X, finger11Y, 12);  
    fill(0, 160, 90);  circle(finger12X, finger12Y, 12);

    fill(255, 0, 255); circle(pinkyX1, pinkyY1, 14);
    fill(210, 0, 210); circle(pinkyX2, pinkyY2, 12);
    fill(255, 255, 255); circle(thumbX1, thumbY1, 16);
    fill(220, 220, 220); circle(thumbX2, thumbY2, 14);
    pop();
  }
}

// Checks the gesture distances to identity them
function checkHandGestures() {
  if (millis() - lastGestureTime < 1200) return;

  if (hands.length > 0 && hands[0]) {
    let hand = hands[0];

    let middleFingerX = hand.middle_finger_tip ? hand.middle_finger_tip.x : 0;
    let middleFingerY = hand.middle_finger_tip ? hand.middle_finger_tip.y : 0;

    let ringX1 = hand.ring_finger_pip ? hand.ring_finger_pip.x : 0;
    let ringY1 = hand.ring_finger_pip ? hand.ring_finger_pip.y : 0;

    let pinkyX1 = hand.pinky_finger_tip ? hand.pinky_finger_tip.x : (hand.pinky_tip ? hand.pinky_tip.x : 0);
    let pinkyY1 = hand.pinky_finger_tip ? hand.pinky_finger_tip.y : (hand.pinky_tip ? hand.pinky_tip.y : 0);
    let pinkyX2 = hand.pinky_finger_dip ? hand.pinky_finger_dip.x : 0;
    let pinkyY2 = hand.pinky_finger_dip ? hand.pinky_finger_dip.y : 0;

    let thumbX1 = hand.thumb_tip ? hand.thumb_tip.x : 0;
    let thumbY1 = hand.thumb_tip ? hand.thumb_tip.y : 0;

    if (dist(middleFingerX, middleFingerY, thumbX1, thumbY1) < 35) {
      selectAnswer(0);
      filter(POSTERIZE, 5);
    } else if (dist(ringX1, ringY1, thumbX1, thumbY1) < 35) {
      selectAnswer(1);
    } else if (dist(thumbX1, thumbY1, pinkyX1, pinkyY1) < 35 || dist(thumbX1, thumbY1, pinkyX2, pinkyY2) < 35) {
      selectAnswer(2);
    }
  }
}

function checkScreenshotModeGestures() {
  if (millis() - lastGestureTime < 2200) {
    gestureHoldStart = 0;
    activeGestureType = "";
    return;
  }

  if (hands.length > 0 && hands[0]) {
    let hand = hands[0];

    let middleFingerX = hand.middle_finger_tip ? hand.middle_finger_tip.x : 0;
    let middleFingerY = hand.middle_finger_tip ? hand.middle_finger_tip.y : 0;

    let ringX1 = hand.ring_finger_pip ? hand.ring_finger_pip.x : 0;
    let ringY1 = hand.ring_finger_pip ? hand.ring_finger_pip.y : 0;

    let pinkyX1 = hand.pinky_finger_tip ? hand.pinky_finger_tip.x : (hand.pinky_tip ? hand.pinky_tip.x : 0);
    let pinkyY1 = hand.pinky_finger_tip ? hand.pinky_finger_tip.y : (hand.pinky_tip ? hand.pinky_tip.y : 0);
    let pinkyX2 = hand.pinky_finger_dip ? hand.pinky_finger_dip.x : 0;
    let pinkyY2 = hand.pinky_finger_dip ? hand.pinky_finger_dip.y : 0;

    let thumbX1 = hand.thumb_tip ? hand.thumb_tip.x : 0;
    let thumbY1 = hand.thumb_tip ? hand.thumb_tip.y : 0;

    let detectedGesture = "";
    if (subMode === 'SCREENSHOT' && dist(middleFingerX, middleFingerY, thumbX1, thumbY1) < 28) {
      detectedGesture = "CAPTURE";
    } else if (dist(ringX1, ringY1, thumbX1, thumbY1) < 28) {
      detectedGesture = "DONE";
    } else if (dist(thumbX1, thumbY1, pinkyX1, pinkyY1) < 28 || dist(thumbX1, thumbY1, pinkyX2, pinkyY2) < 28) {
      detectedGesture = "TOGGLE";
    }

    if (detectedGesture !== "") {
      if (activeGestureType !== detectedGesture) {
        activeGestureType = detectedGesture;
        gestureHoldStart = millis();
      } else if (millis() - gestureHoldStart >= 1000) {
        if (detectedGesture === "CAPTURE") {
          captureOutlineBox();
          subMode = 'DRAW';
        } else if (detectedGesture === "DONE") {
          feedbackMessage = "SCREENSHOT COMPLETE! MOVING ON...";
          countdownTimer = millis();
          state = 'COUNTDOWN';
        } else if (detectedGesture === "TOGGLE") {
          subMode = (subMode === 'SCREENSHOT') ? 'DRAW' : 'SCREENSHOT';
        }
        lastGestureTime = millis();
        gestureHoldStart = 0;
        activeGestureType = "";
      }
    } else {
      gestureHoldStart = 0;
      activeGestureType = "";
    }
  }
}

// 
function selectAnswer(optionIndex) {
  let selectedScore = questions[currentQuestion].options[optionIndex].score;
  lastPointsChanged = selectedScore;
  weirdnessScore += selectedScore;
  lastGestureTime = millis();

  if (selectedScore < 20) {
    lastPaintX = -1;
    lastPaintY = -1;
    subMode = 'SCREENSHOT';
    state = 'SCREENSHOT_MODE';
  } else {
    feedbackMessage = "GREAT WEIRD CHOICE! (+ " + selectedScore + " pts)";
    countdownTimer = millis();
    state = 'COUNTDOWN';
  }
}

function advanceQuestion() {
  currentQuestion++;
  if (currentQuestion >= questions.length) {
    state = 'RESULT';
  } else {
    lastGestureTime = millis();
    state = 'QUIZ';
  }
}

function drawResultScreen() {
  image(video, 0, 0, width, height);
  image(drawBuffer, 0, 0);

  push();
  fill(0, 190);
  rect(0, height / 2 - 115, width, 240);

  textAlign(CENTER, CENTER);
  textSize(28);

  let vibeColor;
  let vibeHeadline;
  let vibePhrase;

  if (weirdnessScore < 100) {
    vibeColor = color(255, 50, 100);
    vibeHeadline = "TOO BORING! DRESS WEIRDER!";
    vibePhrase = "Vibe-O-Meter: Not liking ur vibe"; //at the end if your weirdness scoree is less than 100, we don't like your vibes
  } else if (weirdnessScore <= 150) {
    vibeColor = color(255, 255, 0); 
    vibeHeadline = "ALMOST WEIRD ENOUGH!"; //at the end if your weirdenss score is 150  or less we kinda like it i guess
    vibePhrase = "Vibe-O-Meter: ur okay i guess";
  } else {
    vibeColor = color(0, 255, 150);
    vibeHeadline = "WEIRD ENOUGH! OUTFIT APPROVED!"; //if it's over 150 or over 200, then we like your vibe the mostest
    vibePhrase = "Vibe-O-Meter: yassss fantabulous vibes!";
  }

  fill(vibeColor);
  text(vibeHeadline, width / 2, height / 2 - 75);
  textSize(22);
  text(vibePhrase, width / 2, height / 2 - 35);

  let meterW = 360;
  let meterH = 18;
  let meterX = width / 2 - meterW / 2;
  let meterY = height / 2 - 2;
  let normalizedScore = constrain(map(weirdnessScore, -300, 250, 0, 1), 0, 1);

  rectMode(CORNER);
  fill(60);
  noStroke();
  rect(meterX, meterY, meterW, meterH, 9);

  fill(vibeColor);
  rect(meterX, meterY, meterW * normalizedScore, meterH, 9);

  fill(255);
  textAlign(CENTER, CENTER);
  textSize(20);
  text("Final Weirdness Score: " + weirdnessScore, width / 2, height / 2 + 45);
  textSize(16);
  text("Press 'R' to restart", width / 2, height / 2 + 85);
  pop();
}

function gotHands(results) {
  hands = results;
}

// mouse clicking to go bewtween each of the modes
function mousePressed() {
  if (state === 'START') {
    if (mouseX > width / 2 - 110 && mouseX < width / 2 + 110 &&
        mouseY > height / 2 + 45 && mouseY < height / 2 + 95) {
      countdownTimer = millis();
      state = 'START_COUNTDOWN';
    }
  } else if (state === 'SCREENSHOT_MODE') {
    // Check Mode Toggle button click
    if (mouseX > width - 210 && mouseX < width - 15 &&
        mouseY > 20 && mouseY < 56) {
      subMode = (subMode === 'SCREENSHOT') ? 'DRAW' : 'SCREENSHOT';
      return;
    }

    if (subMode === 'SCREENSHOT') {
      // Check CAPTURE [S] label click
      if (mouseX > boxX && mouseX < boxX + 110 &&
          mouseY > boxY - 28 && mouseY < boxY - 4) {
        captureOutlineBox();
        subMode = 'DRAW';
        return;
      }

      //bottom corners of the screenshotting to resize the box, works with the key though, if you generally change your distance from the box as it is orginally set, it still can work handsfree
      if (mouseX > boxX + boxW - 22 && mouseX < boxX + boxW + 6 &&
          mouseY > boxY + boxH - 22 && mouseY < boxY + boxH + 6) {
        isResizingBox = true;
        return;
      }

     
      if (mouseX > boxX && mouseX < boxX + boxW &&
          mouseY > boxY && mouseY < boxY + boxH) {
        isDraggingBox = true;
        dragOffsetX = mouseX - boxX;
        dragOffsetY = mouseY - boxY;
      }
    }
  }
}
//mouse controls for the quiz start, restart, toggle, screenshotbox

function mouseDragged() {
  if (state === 'SCREENSHOT_MODE' && subMode === 'SCREENSHOT') {
    if (isResizingBox) {
      boxW = constrain(mouseX - boxX, 40, width - boxX);
      boxH = constrain(mouseY - boxY, 40, height - boxY);
    } else if (isDraggingBox) {
      boxX = constrain(mouseX - dragOffsetX, 0, width - boxW);
      boxY = constrain(mouseY - dragOffsetY, 30, height - boxH);
    }
  }
}

function mouseReleased() {
  isDraggingBox = false;
  isResizingBox = false;
}

// Keyboard controls per state
function keyPressed() {
  if (state === 'START') {
    if (key === ' ' || keyCode === ENTER) {
      countdownTimer = millis();
      state = 'START_COUNTDOWN';
    }
  } else if (state === 'QUIZ') {
    if (key === '1') selectAnswer(0);
    if (key === '2') selectAnswer(1);
    if (key === '3') selectAnswer(2);
  } else if (state === 'SCREENSHOT_MODE') {
    if (key === 't' || key === 'T') {
      subMode = (subMode === 'SCREENSHOT') ? 'DRAW' : 'SCREENSHOT';
    }
    if ((key === 's' || key === 'S') && subMode === 'SCREENSHOT') {
      captureOutlineBox();
      subMode = 'DRAW';
    }
    if (key === ' ') {
      feedbackMessage = "SCREENSHOT COMPLETE! MOVING ON...";
      countdownTimer = millis();
      state = 'COUNTDOWN';
    }
    if (key === 'c' || key === 'C') { //clear the drawing, but i also would hope you don't until you are satified
      drawBuffer.clear();
      lastPaintX = -1;
      lastPaintY = -1;
    }

    if (keyCode === UP_ARROW) {
      brushSize = min(brushSize + 10, 200);
    } else if (keyCode === DOWN_ARROW) {
      brushSize = max(brushSize - 10, 10);
    }
  } else if (state === 'RESULT') {
    if (key === 'r' || key === 'R') { //restarts the entrie quiz
      currentQuestion = 0;
      weirdnessScore = 0;
      lastPointsChanged = 0;
      drawBuffer.clear();
      state = 'START';
    }
  }
}

*/ //LLM body form outline suggestion
/*
let handPose;
let video;
let hands = [];

// Mosaic & Capture Variables
let userImg = null;
let drawBuffer;
let brushSize = 40;

// Finger Camera Box Crop Coordinates
let currentCropX = 0;
let currentCropY = 0;
let currentCropSize = 100;

// Quiz States: 'START', 'START_COUNTDOWN', 'QUIZ', 'COUNTDOWN', 'MOSAIC_DRAW', 'RESULT'
let state = 'START';
let currentQuestion = 0;
let weirdnessScore = 0;

// Countdown Delay Variables
let countdownTimer = 0;
let countdownDuration = 5000;
let feedbackMessage = "";

let lastGestureTime = 0;

// Quiz Questions with hidden point values
let questions = [
  {
    prompt: "Q1: What is a cute outfit?",
    options: [
      { text: "Black shirt & grey pants", score: -30 },
      { text: "Stripes & plaid mix", score: 20 },
      { text: "Full dinosaur costume", score: 30 }
    ]
  },
  {
    prompt: "Q2: Pick your dream hat:",
    options: [
      { text: "Plain black beanie", score: -20 },
      { text: "Neon bucket hat", score: 20 },
      { text: "Giant fruit basket hat", score: 30 }
    ]
  },
  {
    prompt: "Q3: What shoes are you wearing?",
    options: [
      { text: "Standard white sneakers", score: -20 },
      { text: "Mismatched colored boots", score: 20 },
      { text: "Light-up roller skates", score: 30 }
    ]
  },
  {
    prompt: "Q4: Favorite accessory?",
    options: [
      { text: "Simple silver watch", score: -10 },
      { text: "Layered chunky necklaces", score: 20 },
      { text: "LED fairy light cape", score: 30 }
    ]
  },
  {
    prompt: "Q5: Your color philosophy:",
    options: [
      { text: "Neutrals only", score: -30 },
      { text: "Clashing primary colors", score: 20 },
      { text: "Rainbow glitter explosion", score: 30 }
    ]
  }
];

// p5.js v2 async setup (no preload needed!)
async function setup() {
  let c = createCanvas(800, 600);

  // Drag and drop image fallback
  c.drop(gotFile);

  // Drawing canvas buffer layer
  drawBuffer = createGraphics(800, 600);
  drawBuffer.imageMode(CENTER);

  // Set up live webcam feed
  video = createCapture(VIDEO, { flipped: true });
  video.size(800, 600);
  video.hide();

  // Load ml5.handPose model asynchronously
  handPose = await ml5.handPose({ maxHands: 1, flipped: true });
  handPose.detectStart(video, gotHands);
}

function gotFile(file) {
  if (file.type === 'image') {
    userImg = loadImage(file.data);
  }
}

function draw() {
  background(20);

  if (state === 'START') {
    drawStartScreen();
  } else if (state === 'START_COUNTDOWN') {
    drawStartCountdownScreen();
  } else if (state === 'QUIZ') {
    drawQuiz();
    if (hands.length > 0) {
      drawHandKeypoints(false);
      checkHandGestures();
    }
  } else if (state === 'COUNTDOWN') {
    drawCountdownScreen();
  } else if (state === 'MOSAIC_DRAW') {
    drawMosaicChallengeScreen();
    drawBezierMannequin();      // Overlay digital mannequin using Bezier curves!
    if (hands.length > 0) {
      drawFingerCaptureBox();   // Frame live camera objects between thumb & index
      drawHandKeypoints(true);  // Paint mosaic trail with index finger!
    }
  } else if (state === 'RESULT') {
    drawResultScreen();
    drawBezierMannequin();      // Show final outfit draping on mannequin!
  }
}

// Draw Mannequin Form using Bezier Curves
function drawBezierMannequin() {
  push();
  stroke(0, 255, 255);
  strokeWeight(3);
  noFill();

  let cx = width / 2;
  let topY = 220;

  // Neck and Shoulders (Bezier Curves)
  bezier(cx - 30, topY, cx - 50, topY + 20, cx - 120, topY + 40, cx - 140, topY + 80);
  bezier(cx + 30, topY, cx + 50, topY + 20, cx + 120, topY + 40, cx + 140, topY + 80);

  // Waist & Torso Contour (Bezier Curves)
  stroke("magenta");
  bezier(cx - 140, topY + 80, cx - 100, topY + 160, cx - 50, topY + 200, cx - 70, topY + 300);
  bezier(cx + 140, topY + 80, cx + 100, topY + 160, cx + 50, topY + 200, cx + 70, topY + 300);

  // Base Pedestal
  stroke(255, 255, 0);
  line(cx - 70, topY + 300, cx + 70, topY + 300);
  line(cx, topY + 300, cx, height - 30);
  line(cx - 60, height - 30, cx + 60, height - 30);
  pop();
}

// Start Title Screen
function drawStartScreen() {
  image(video, 0, 0, width, height);

  push();
  fill(0, 200);
  rect(0, 0, width, height);

  textAlign(CENTER, CENTER);
  textFont('Bitcount Grid Single');
  fill("cyan");
  textSize(32);
  text("DRESS WEIRDER QUIZ", width / 2, height / 2 - 80);

  fill(255);
  textSize(18);
  text("Are you weird enough?", width / 2, height / 2 - 20);
  textSize(14);
  text("Use hand gestures to answer questions. Boring choices make you draw!", width / 2, height / 2 + 10);

  // Start Button Box
  fill("magenta");
  rectMode(CENTER);
  rect(width / 2, height / 2 + 70, 220, 50, 10);

  fill(0);
  textSize(20);
  text("START QUIZ", width / 2, height / 2 + 70);
  pop();
}

function drawStartCountdownScreen() {
  image(video, 0, 0, width, height);
  image(drawBuffer, 0, 0);

  startQuizHeader();

  let elapsed = millis() - countdownTimer;
  let remainingSeconds = ceil((countdownDuration - elapsed) / 1000);

  push();
  fill(0, 210);
  rect(0, height / 2 - 90, width, 180);

  fill(0, 255, 150);
  textAlign(CENTER, CENTER);
  textSize(26);
  text("GET READY!", width / 2, height / 2 - 45);

  fill(255);
  textSize(16);
  text("Move your hands out of frame until you're ready to pick an answer.", width / 2, height / 2 - 5);

  fill(255, 255, 0);
  textSize(22);
  text("Starting in " + remainingSeconds + "...", width / 2, height / 2 + 40);
  pop();

  if (elapsed >= countdownDuration) {
    state = 'QUIZ';
  }
}

function startQuizHeader() {
  push();
  textFont('Bitcount Grid Single');
  textAlign(LEFT, TOP);
  textSize(22);
  stroke(2);

  fill("cyan");
  text("IDM Creative Coding: Outfit Quiz", 10, 25);

  if (state === 'QUIZ') {
    fill(0, 255, 150);
    text("Quiz Mode: Use Gestures 1, 2, 3 or Keys 1, 2, 3", 10, 55);
  } else if (state === 'MOSAIC_DRAW') {
    fill(255, 255, 0);
    text("Mosaic Mode: Press 'S' to Snap | Press 'P' to Save Screenshot", 10, 55);
  } else if (state === 'COUNTDOWN' || state === 'START_COUNTDOWN') {
    fill(0, 200, 255);
    text("Get ready...", 10, 55);
  }
  pop();
}

function drawQuiz() {
  image(video, 0, 0, width, height);
  image(drawBuffer, 0, 0);

  startQuizHeader();

  let q = questions[currentQuestion];

  push();
  fill(255);
  textAlign(LEFT, TOP);
  textSize(22);
  text(q.prompt, 40, 110);

  textSize(17);
  fill(255, 255, 0);
  text("Option 1 (Gesture 1): " + q.options.text, 40, 170, 720);

  fill(0, 255, 255);
  text("Option 2 (Gesture 2): " + q.options.text, 40, 230, 720);

  fill(255, 0, 255);
  text("Option 3 (Gesture 3): " + q.options.text, 40, 290, 720);
  pop();

  push();
  fill(0, 180);
  rect(0, height - 70, width, 70);
  fill(255);
  textAlign(CENTER, CENTER);
  textSize(16);
  text("Question " + (currentQuestion + 1) + " of 5 | Score: " + weirdnessScore, width / 2, height - 40);
  text("Make gestures 1, 2, 3 or press keys 1, 2, 3 to pick!", width / 2, height - 18);
  pop();
}

function drawCountdownScreen() {
  image(video, 0, 0, width, height);
  image(drawBuffer, 0, 0);

  startQuizHeader();

  let elapsed = millis() - countdownTimer;
  let remainingSeconds = ceil((countdownDuration - elapsed) / 1000);

  push();
  fill(0, 200);
  rect(0, height / 2 - 80, width, 160);

  fill(0, 255, 150);
  textAlign(CENTER, CENTER);
  textSize(28);
  text(feedbackMessage, width / 2, height / 2 - 20);

  fill(255, 255, 0);
  textSize(20);
  text("Next question in " + remainingSeconds + "...", width / 2, height / 2 + 30);
  pop();

  if (elapsed >= countdownDuration) {
    advanceQuestion();
  }
}

function drawMosaicChallengeScreen() {
  image(video, 0, 0, width, height);
  image(drawBuffer, 0, 0);

  startQuizHeader();

  push();
  fill(0, 190);
  rect(0, 95, width, 95);

  fill(255, 100, 100);
  textAlign(CENTER, TOP);
  textSize(22);
  text("TOO BORING! WEIRD MOSAIC CHALLENGE!", width / 2, 102);

  fill(255);
  textSize(14);
  text("1. Press 'S' to SNAP photo | Press 'P' to SAVE screenshot PNG", width / 2, 130);
  text("2. Move index finger to draw mosaic tiles onto mannequin! Press SPACEBAR when done.", width / 2, 150);
  text("Press UP/DOWN arrows to resize brush | Press 'C' to clear canvas", width / 2, 170);
  pop();
}

function drawFingerCaptureBox() {
  if (hands.length > 0 && hands) {
    let hand = hands;
    let fingerX = hand.index_finger_tip ? hand.index_finger_tip.x : 0;
    let fingerY = hand.index_finger_tip ? hand.index_finger_tip.y : 0;
    let thumbX  = hand.thumb_tip ? hand.thumb_tip.x : 0;
    let thumbY  = hand.thumb_tip ? hand.thumb_tip.y : 0;

    let d = dist(fingerX, fingerY, thumbX, thumbY);
    currentCropSize = max(40, d);

    let centerX = (fingerX + thumbX) / 2;
    let centerY = (fingerY + thumbY) / 2;

    currentCropX = constrain(centerX - currentCropSize / 2, 0, width - currentCropSize);
    currentCropY = constrain(centerY - currentCropSize / 2, 0, height - currentCropSize);

    push();
    stroke(0, 255, 255);
    strokeWeight(3);
    noFill();
    rectMode(CORNER);
    rect(currentCropX, currentCropY, currentCropSize, currentCropSize);

    fill(0, 255, 255);
    noStroke();
    textAlign(CENTER, BOTTOM);
    textSize(13);
    text("CAMERA BOX (Press 'S' to Snap)", centerX, currentCropY - 6);
    pop();
  }
}

function drawHandKeypoints(enableMosaic) {
  if (hands.length > 0 && hands) {
    let hand = hands;

    let finger1X = hand.index_finger_tip ? hand.index_finger_tip.x : 0;
    let finger1Y = hand.index_finger_tip ? hand.index_finger_tip.y : 0;

    if (enableMosaic && userImg) {
      drawBuffer.image(userImg, finger1X, finger1Y, brushSize, brushSize);
    }

    push();
    noStroke();
    fill(255, 0, 0);
    circle(finger1X, finger1Y, 18);
    pop();
  }
}

function checkHandGestures() {
  if (millis() - lastGestureTime < 1200) return;

  if (hands.length > 0 && hands) {
    let hand = hands;

    let middleFingerX = hand.middle_finger_tip ? hand.middle_finger_tip.x : 0;
    let middleFingerY = hand.middle_finger_tip ? hand.middle_finger_tip.y : 0;

    let ringX1 = hand.ring_finger_pip ? hand.ring_finger_pip.x : 0;
    let ringY1 = hand.ring_finger_pip ? hand.ring_finger_pip.y : 0;

    let pinkyX1 = hand.pinky_finger_tip ? hand.pinky_finger_tip.x : 0;
    let pinkyY1 = hand.pinky_finger_tip ? hand.pinky_finger_tip.y : 0;

    let thumbX1 = hand.thumb_tip ? hand.thumb_tip.x : 0;
    let thumbY1 = hand.thumb_tip ? hand.thumb_tip.y : 0;

    if (dist(middleFingerX, middleFingerY, thumbX1, thumbY1) < 35) {
      selectAnswer(0);
    } else if (dist(ringX1, ringY1, thumbX1, thumbY1) < 35) {
      selectAnswer(1);
    } else if (dist(thumbX1, thumbY1, pinkyX1, pinkyY1) < 35) {
      selectAnswer(2);
    }
  }
}

function selectAnswer(optionIndex) {
  let selectedScore = questions[currentQuestion].options[optionIndex].score;
  weirdnessScore += selectedScore;
  lastGestureTime = millis();

  if (selectedScore < 20) {
    state = 'MOSAIC_DRAW';
  } else {
    feedbackMessage = "GREAT WEIRD CHOICE! (+ " + selectedScore + " pts)";
    countdownTimer = millis();
    state = 'COUNTDOWN';
  }
}

function advanceQuestion() {
  currentQuestion++;
  if (currentQuestion >= questions.length) {
    state = 'RESULT';
  } else {
    state = 'QUIZ';
  }
}

function drawResultScreen() {
  image(video, 0, 0, width, height);
  image(drawBuffer, 0, 0);

  push();
  fill(0, 200);
  rect(0, 0, width, height);

  textAlign(CENTER, CENTER);
  textSize(32);

  if (weirdnessScore < 30) {
    fill(255, 50, 100);
    text("TOO BORING! DRESS WEIRDER!", width / 2, height / 2 - 50);
  } else {
    fill(0, 255, 150);
    text("WEIRD ENOUGH! OUTFIT APPROVED!", width / 2, height / 2 - 50);
  }

  fill(255);
  textSize(20);
  text("Final Score: " + weirdnessScore, width / 2, height / 2);
  textSize(16);
  text("Press 'P' to save final artwork screenshot! | Press 'R' to restart", width / 2, height / 2 + 50);
  pop();
}

function gotHands(results) {
  hands = results;
}

function mousePressed() {
  if (state === 'START') {
    if (mouseX > width / 2 - 110 && mouseX < width / 2 + 110 &&
        mouseY > height / 2 + 45 && mouseY < height / 2 + 95) {
      countdownTimer = millis();
      state = 'START_COUNTDOWN';
    }
  }
}

function keyPressed() {
  if (state === 'START') {
    if (key === ' ' || keyCode === ENTER) {
      countdownTimer = millis();
      state = 'START_COUNTDOWN';
    }
  } else if (state === 'QUIZ') {
    if (key === '1') selectAnswer(0);
    if (key === '2') selectAnswer(1);
    if (key === '3') selectAnswer(2);
  } else if (state === 'MOSAIC_DRAW' || state === 'RESULT') {
    // Snap live photo from finger camera box
    if (key === 's' || key === 'S') {
      userImg = video.get(currentCropX, currentCropY, currentCropSize, currentCropSize);
    }
    // Screenshot canvas export!
    if (key === 'p' || key === 'P') {
      saveCanvas('outfit_mosaic', 'png');
    }
    if (key === ' ') {
      feedbackMessage = "MOSAIC COMPLETE! MOVING ON...";
      countdownTimer = millis();
      state = 'COUNTDOWN';
    }
    if (key === 'c' || key === 'C') drawBuffer.clear();

    if (keyCode === UP_ARROW) {
      brushSize = min(brushSize + 10, 200);
    } else if (keyCode === DOWN_ARROW) {
      brushSize = max(brushSize - 10, 10);
    }
  }

  if (state === 'RESULT') {
    if (key === 'r' || key === 'R') {
      currentQuestion = 0;
      weirdnessScore = 0;
      drawBuffer.clear();
      state = 'START';
    }
  }
}


*/















// Daniel Shiffman
// https://thecodingtrain.com/CodingChallenges/024-perlinnoiseflowfield.html

// Steve's Makerspace added color, put some variables at the top, added click on canvas to pause, and added hit "s" to print canvas to jpg.  Play with variables below, lines 7 - 15.
// https://youtu.be/CSMcrKouQ3o

// Daniel Shiffman
// http://codingtra.in
// http://patreon.com/codingtrain
// Code for: https://youtu.be/BjoM9oKOAKY
//vectors from online coding tutorial

/*

class Particle {
  constructor() {
    this.pos = createVector(random(width), random(height));
    this.vel = createVector(0, 0);
    this.acc = createVector(0, 0);
    this.maxspeed = 4;
    this.prevPos = this.pos.copy();
  }

  update() {
    this.vel.add(this.acc);
    this.vel.limit(this.maxspeed);
    this.pos.add(this.vel);
    this.acc.mult(0);
  }

  follow(vectors) {
    var x = floor(this.pos.x / scl);
    var y = floor(this.pos.y / scl);
    var index = x + y * cols;
    var force = vectors[index];
    this.applyForce(force);
  }

  applyForce(force) {
    this.acc.add(force);
  }

  show() {
    stroke(hu,sat,brt,alph);
    strokeWeight(partStroke);
    line(this.pos.x, this.pos.y, this.prevPos.x, this.prevPos.y);
    this.updatePrev();
  }

  updatePrev() {
    this.prevPos.x = this.pos.x;
    this.prevPos.y = this.pos.y;
  }

  edges() {
    if (this.pos.x > width) {
      this.pos.x = 0;
      this.updatePrev();
    }
    if (this.pos.x < 0) {
      this.pos.x = width;
      this.updatePrev();
    }
    if (this.pos.y > height) {
      this.pos.y = 0;
      this.updatePrev();
    }
    if (this.pos.y < 0) {
      this.pos.y = height;
      this.updatePrev();
    }

  }

}

var colorInc = 0.5;  // Color change speed
var sat = 100; // saturation max 100
var brt = 100; // brightness max 100
var alph = 10; // alpha max 100
var numbPart = 300; // number of particles
var partStroke = 1; // line width
var angMult = 25; // 0.1 = straighter lines; 25+ = sharp curves
var angTurn = 1; // adjust angle for straight lines (after adjusting angMult)
var zOffInc = 0.0003; // speed of vector changes
var inc = 0.1;
var scl = 10;
var cols, rows;
var zoff = 0;
var fr;
var particles = [];
var flowfield;
var hu = 0;
var p = 1;

function setup() {
  createCanvas(windowWidth-20, windowHeight-20);
  colorMode(HSB,359,100,100,100);

  cols = floor(width / scl);
  rows = floor(height / scl);
  fr = createP('');

  flowfield = new Array(cols * rows);

  for (var i = 0; i < numbPart; i++) {
    particles[i] = new Particle();
  }
  background(0);
}

function draw() {
  if (p>0){
  var yoff = 0;
  for (var y = 0; y < rows; y++) {
    var xoff = 0;
    for (var x = 0; x < cols; x++) {
      var index = x + y * cols;
      var angle = noise(xoff, yoff, zoff)*angMult+angTurn;  
      var v = p5.Vector.fromAngle(angle);
      v.setMag(1);
      flowfield[index] = v;
      xoff += inc;
      // stroke(100, 50);
      // push();
      // translate(x * scl, y * scl);
      // rotate(v.heading());
      // strokeWeight(1);
      // line(0, 0, scl, 0);
      // pop();
    }
    yoff += inc;

    zoff += zOffInc;
  }

  for (var i = 0; i < particles.length; i++) {
    particles[i].follow(flowfield);
    particles[i].update();
    particles[i].edges();
    particles[i].show();
  }

  // fr.html(floor(frameRate()));
  hu +=colorInc; if (hu >359){hu=0}
}
}
function mousePressed(){
  p=p*-1;
}
// Save art as jpg.
function keyTyped() {
  if (key === "s") {
    save("myCanvas.jpg");
  }
}

//if previous is false and current is true then show the mosaic and don't move out to the next gesture


/*
my intial handpose set up to recongize each number to answer quiz questions
let handPose;
let video;
let hands = [];
let isDetecting = false;


async function setup() {
  handPose = await ml5.handPose();
  
  createCanvas(640, 480);
  // Create the webcam video and hide it
  video = createCapture(VIDEO);
  video.size(640, 480);
  video.hide();
}

function draw() {
  // Draw the webcam video
  image(video, 0, 0, width, height);
/*
  // Draw all the tracked hand points
  for (let i = 0; i < hands.length; i++) {
    let hand = hands[i];
    for (let j = 0; j < hand.keypoints.length; j++) {
      let keypoint = hand.keypoints[j];
      fill(0, 255, 0);
      noStroke();
      circle(keypoint.x, keypoint.y, 10);
    }
  }
*/

/*
function drawNumberOne() {
  if (hands.length > 0) {
    //THE NUMBER ONE
  let finger1X = hands[0].index_finger_tip.x;
  let finger1Y = hands[0].index_finger_tip.y;
  let finger2X = hands[0].index_finger_dip.x;
  let finger2Y = hands[0].index_finger_dip.y;
  let finger3X = hands[0].index_finger_pip.x;
  let finger3Y = hands[0].index_finger_pip.y;
  let finger4X = hands[0].index_finger_mcp.x;
  let finger4Y = hands[0].index_finger_mcp.y;
  //this draws the entire index finger and now i need themiddle finger and the thumb touching to draw out the number one
  let middleFingerX = hands[0].middle_finger_tip.x;
  let middleFingerY = hands[0].middle_finger_tip.y;
  let thumbX = hands[0].thumb_tip.x;
  let thumbY = hands[0].thumb_tip.y;

   if(dist(middleFingerX, middleFingerY, thumbX, thumbY)<30){
      filter(POSTERIZE, 5);
   }
    //now i can start the quiz for each geature

  noStroke();
  fill(255, 255, 0);
  circle(finger1X, finger1Y, 20);
  // Draw a red circle on the thumb
  fill(255, 0, 0);
  circle(finger2X, finger2Y, 20);  
  fill(255, 0, 255);
  circle(finger3X, finger3Y, 20);  
  fill(0, 255, 255);
  circle(finger4X, finger4Y, 20);
  fill(0, 255, 0);
  circle(middleFingerX, middleFingerY, 20);
  fill(255, 0, 0);
  circle(thumbX, thumbY, 20);
}
}
*/

/*
//function drawNumberTwo() {
 if (hands.length > 0) {
    //THE NUMBER TWO
    //tracks entire index and middle finger
  let finger1X = hands[0].index_finger_tip.x;
  let finger1Y = hands[0].index_finger_tip.y;
  let finger2X = hands[0].index_finger_dip.x;
  let finger2Y = hands[0].index_finger_dip.y;
  let finger3X = hands[0].index_finger_pip.x;
  let finger3Y = hands[0].index_finger_pip.y;
  let finger4X = hands[0].index_finger_mcp.x;
  let finger4Y = hands[0].index_finger_mcp.y;
  let finger5X = hands[0].middle_finger_tip.x;
  let finger5Y = hands[0].middle_finger_tip.y;
  let finger6X = hands[0].middle_finger_dip.x;
  let finger6Y = hands[0].middle_finger_dip.y;
  let finger7X = hands[0].middle_finger_pip.x;
  let finger7Y = hands[0].middle_finger_pip.y;
  let finger8X = hands[0].middle_finger_mcp.x;
  let finger8Y = hands[0].middle_finger_mcp.y;
  let middleFingerX = hands[0].middle_finger_tip.x;
  let middleFingerY = hands[0].middle_finger_tip.y;
 
  //connects hands for the piece sign
  //tracks the thumb touching the pip of my finger, because when i fold it, the tip isn't in alignment
  let ringX1 = hands[0].ring_finger_pip.x;
  let ringY1 = hands[0].ring_finger_pip.y;
  let thumbX = hands[0].thumb_tip.x;
  let thumbY = hands[0].thumb_tip.y;

   if(dist(ringX1, ringY1, thumbX, thumbY)<30){
      filter(BLUR, 5);
   }
    //now i can start the quiz for each gesture

  noStroke();
  fill(255, 255, 0);
  circle(finger1X, finger1Y, 20);
  // Draw a red circle on the thumb
  fill(255, 0, 0);
  circle(finger2X, finger2Y, 20);  
  fill(255, 0, 255);
  circle(finger3X, finger3Y, 20);  
  fill(0, 255, 255);
  circle(finger4X, finger4Y, 20);
  fill(255, 255, 0);
  circle(finger5X, finger5Y, 20);
  fill(255, 0, 0);
  circle(finger6X, finger6Y, 20);  
  fill(255, 0, 255);
  circle(finger7X, finger7Y, 20);  
  fill(0, 255, 255);
  circle(finger8X, finger8Y, 20);
  fill(0, 255, 0);
  circle(middleFingerX, middleFingerY, 20);
  fill(255, 0, 0);
  circle(thumbX, thumbY, 20);
  fill(255, 0, 0);
  circle(ringX1, ringY1, 20);
}


//function drawNumberThree() {
  if (hands.length > 0) {
    //THE NUMBER THREE
    //tracks entire index, middle, and ring finger for the number three
    let finger1X = hands[0].index_finger_tip.x;
    let finger1Y = hands[0].index_finger_tip.y;
    let finger2X = hands[0].index_finger_dip.x;
    let finger2Y = hands[0].index_finger_dip.y;
    let finger3X = hands[0].index_finger_pip.x;
    let finger3Y = hands[0].index_finger_pip.y;
    let finger4X = hands[0].index_finger_mcp.x;
    let finger4Y = hands[0].index_finger_mcp.y;
    let finger5X = hands[0].middle_finger_tip.x;
    let finger5Y = hands[0].middle_finger_tip.y;
    let finger6X = hands[0].middle_finger_dip.x;
    let finger6Y = hands[0].middle_finger_dip.y;
    let finger7X = hands[0].middle_finger_pip.x;
    let finger7Y = hands[0].middle_finger_pip.y;
    let finger8X = hands[0].middle_finger_mcp.x;
    let finger8Y = hands[0].middle_finger_mcp.y;
    let finger9X = hands[0].ring_finger_tip.x;
    let finger9Y = hands[0].ring_finger_tip.y;
    let finger10X = hands[0].ring_finger_dip.x;
    let finger10Y = hands[0].ring_finger_dip.y;
    let finger11X = hands[0].ring_finger_pip.x;
    let finger11Y = hands[0].ring_finger_pip.y;
    let finger12X = hands[0].ring_finger_mcp.x;
    let finger12Y = hands[0].ring_finger_mcp.y;
    let pinkyX1 = hands[0].pinky_finger_tip.x;
    let pinkyY1 = hands[0].pinky_finger_tip.y;
    let pinkyX2 = hands[0].pinky_finger_dip.x;
    let pinkyY2 = hands[0].pinky_finger_dip.y;
    let thumbX1 = hands[0].thumb_tip.x;
    let thumbY1 = hands[0].thumb_tip.y;
    let thumbX2 = hands[0].thumb_ip.x;
    let thumbY2 = hands[0].thumb_ip.y;


    //sees if thumb is touching the pinky  to change
  
    //i got a more precise geature control readding when I added other points, but i'm testing all three gestrues to see how to differentiate better

   if(dist(thumbX1, thumbY1, pinkyX1, pinkyY1)<30 || dist(thumbX2, thumbY2, pinkyX2, pinkyY2)<30){
      filter(INVERT, 5);
   }
    //now i can start the quiz for each gesture
    //i'm using a few points of the thumb and pink to try to get it more precise and it works decently

    noStroke();
    fill(255, 0, 0);
    circle(finger1X, finger1Y, 20);
    fill(255, 0, 0);
    circle(finger2X, finger2Y, 20);  
    fill(255, 0, 255);
    circle(finger3X, finger3Y, 20);  
    fill(0, 255, 255);
    circle(finger4X, finger4Y, 20);
    fill(255, 255, 0);
    circle(finger5X, finger5Y, 20);
    fill(255, 0, 0);
    circle(finger6X, finger6Y, 20);  
    fill(255, 0, 255);
    circle(finger7X, finger7Y, 20);  
    fill(0, 255, 255);
    circle(finger8X, finger8Y, 20);
    fill(0, 255, 0);
    circle(finger9X, finger9Y, 20);
    fill(255, 0, 0);
    circle(finger10X, finger10Y, 20);  
    fill(255, 0, 255);
    circle(finger11X, finger11Y, 20);  
    fill(0, 255, 255);
    circle(finger12X, finger12Y, 20);
    fill(0, 255, 0);
    circle(pinkyX1, pinkyY1, 20);
    fill(255, 0, 0);
    circle(pinkyX2, pinkyY2, 20);
    fill(255, 0, 0);
    circle(thumbX1, thumbY1, 20);
    fill(255, 0, 0);
    circle(thumbX2, thumbY2, 20);
}

  function startQuiz(){
  fill("cyan"); //teal color
  textSize(25);
  stroke(5);
  textFont('Bitcount Grid Single');
  text("Click keypad to start the quiz", 10, 30);
  if (isDetecting) {
    text("Hand Gesture Detection: On", 10, 60);
  } else {
    text("Hand Gesture Detection: Off", 10, 60);
  }
}


startQuiz();

}

// Toggle detection when mouse is pressed
function mousePressed() {
  toggleDetection();
}

// Call this function to start and stop detection
//When detection is on, the user can begin the quiz, but when it is off, they cannot.
function toggleDetection() {
  if (isDetecting) {
    handPose.detectStop();
    isDetecting = false;
  } else {
    handPose.detectStart(video, gotHands);
    isDetecting = true;
  }
}

// Callback function for when handPose outputs data
function gotHands(results) {
  // Save the output to the hands variable
  hands = results;
}

/*
// posterize on pinch
let video; // camera grabber
let handPose; // ml5.js model
let hands = []; // array to keep track of points

async function setup() {
  createCanvas(800, 600);

  video = createCapture(VIDEO);
  video.size(800, 600);
  video.hide();

  handPose = await ml5.handPose();
  handPose.detectStart(video, gotHands);
}

function draw() {
  background(220);
  image(video, 0, 0);

  if (hands.length > 0) {
    let fingerX = hands[0].index_finger_tip.x;
    let fingerY = hands[0].index_finger_tip.y;
    let thumbX = hands[0].thumb_tip.x;
    let thumbY = hands[0].thumb_tip.y;

    // are the fingers close together?
    if(dist(fingerX, fingerY, thumbX, thumbY)<30){
      filter(POSTERIZE, 5);
    }
    
    // draw the index and thumb
    noStroke();
    fill(180, 20, 220);
    circle(fingerX, fingerY, 20);
    fill(240, 160, 0);
    circle(thumbX, thumbY, 20);
  }
}

function gotHands(results) {
  hands = results;
}
*/
