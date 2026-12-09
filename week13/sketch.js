let handPose;
let video;
let hands = [];

// Mosaic Drag & Drop Variables
let userImg = null;
let drawBuffer;
let brushSize = 40; // Custom brush size variable!

// Quiz States: 'QUIZ', 'MOSAIC_DRAW', 'RESULT'
let state = 'QUIZ';
let currentQuestion = 0;
let weirdnessScore = 0;

let activeFilterText = "";
let filterFlashTime = 0;
let lastGestureTime = 0;

// 5 Quiz Questions with 3 options each
let questions = [
  {
    prompt: "Q1: What is a cute outfit?",
    options: [
      { text: "Black shirt & grey pants (-30 pts)", score: -30 },
      { text: "Stripes & plaid mix (+20 pts)", score: 20 },
      { text: "Full dinosaur costume (+30 pts)", score: 30 }
    ]
  },
  {
    prompt: "Q2: Pick your dream hat:",
    options: [
      { text: "Plain black beanie (-20 pts)", score: -20 },
      { text: "Neon bucket hat (+20 pts)", score: 20 },
      { text: "Giant fruit basket hat (+30 pts)", score: 30 }
    ]
  },
  {
    prompt: "Q3: What shoes are you wearing?",
    options: [
      { text: "Standard white sneakers (-20 pts)", score: -20 },
      { text: "Mismatched colored boots (+20 pts)", score: 20 },
      { text: "Light-up roller skates (+30 pts)", score: 30 }
    ]
  },
  {
    prompt: "Q4: Favorite accessory?",
    options: [
      { text: "Simple silver watch (-10 pts)", score: -10 },
      { text: "Layered chunky necklaces (+20 pts)", score: 20 },
      { text: "LED fairy light cape (+30 pts)", score: 30 }
    ]
  },
  {
    prompt: "Q5: Your color philosophy:",
    options: [
      { text: "Neutrals only (-30 pts)", score: -30 },
      { text: "Clashing primary colors (+20 pts)", score: 20 },
      { text: "Rainbow glitter explosion (+30 pts)", score: 30 }
    ]
  }
];

// In p5.js v2, setup is declared async (no preload needed!)
async function setup() {
  let c = createCanvas(800, 600);

  // Drag and drop image listener on canvas
  c.drop(gotFile);

  // Persistent drawing canvas layer
  drawBuffer = createGraphics(800, 600);
  drawBuffer.imageMode(CENTER);

  // Set up webcam feed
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

  if (state === 'QUIZ') {
    drawQuiz();
    if (hands.length > 0) {
      drawHandKeypoints(false); // Draw 16 joint circles without mosaic trail
      checkHandGestures();      // ONLY check answer gestures during QUIZ state!
    }
  } else if (state === 'MOSAIC_DRAW') {
    drawMosaicChallengeScreen();
    if (hands.length > 0) {
      drawHandKeypoints(true);  // Paint mosaic trail with index finger!
    }
  } else if (state === 'RESULT') {
    drawResultScreen();
  }
}

// Custom Header with embedded font 'Bitcount Grid Single' and push/pop styling
function startQuiz() {
  push();
  textFont('Bitcount Grid Single');
  textAlign(LEFT, TOP);
  textSize(22);
  stroke(2);

  fill("cyan");
  text("DRESS WEIRDER Quiz", 10, 25);
  stroke(0);

  if (state === 'QUIZ') {
    fill(0, 255, 150);
    text("Quiz Mode: Use Gestures 1, 2, 3 or Keys 1, 2, 3", 10, 55);
  } else if (state === 'MOSAIC_DRAW') {
    fill(255, 255, 0);
    text("Mosaic Mode: Brush Size " + brushSize + "px (UP/DOWN arrows)", 10, 55);
  }
  pop();
}

// Render main quiz UI
function drawQuiz() {
  image(video, 0, 0, width, height);
  image(drawBuffer, 0, 0);

  startQuiz();

  let q = questions[currentQuestion];

  push();
  // Dark translucent backdrop so questions & options are always readable over video
  noStroke();
  fill(0, 165);
  rect(25, 95, 750, 240, 12);

  fill(255);
  textAlign(LEFT, TOP);
  textSize(22);
  stroke(0);
  text(q.prompt, 40, 110);

  textSize(17);
  fill(255, 255, 0);
  text("Option 1 (Gesture 1): " + q.options[0].text, 40, 170, 720);

  fill(0, 255, 255);
  text("Option 2 (Gesture 2): " + q.options[1].text, 40, 230, 720);

  fill(255, 0, 255);
  text("Option 3 (Gesture 3): " + q.options[2].text, 40, 290, 720);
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

// Challenge screen when choice is not weird enough
function drawMosaicChallengeScreen() {
  image(video, 0, 0, width, height);
  image(drawBuffer, 0, 0);

  startQuiz();

  push();
  fill(0, 190);
  rect(0, 95, width, 90);

  fill(255, 100, 100);
  textAlign(CENTER, TOP);
  textSize(22);
  text("TOO BORING! WEIRD MOSAIC CHALLENGE!", width / 2, 105);

  fill(255);
  textSize(15);
  if (userImg) {
    text("Draw with index finger! Press UP/DOWN to resize brush. SPACEBAR when done.", width / 2, 135);
  } else {
    text("Drag & drop an image file onto canvas to draw! SPACEBAR when done.", width / 2, 135);
  }
  text("Press 'C' to clear drawing canvas", width / 2, 160);
  pop();
}

// Draw keypoint circles & stamp dropped mosaic image using dynamic brushSize
function drawHandKeypoints(enableMosaic) {
  if (hands.length > 0 && hands[0]) {
    let hand = hands[0];

    // Index finger joints
    let finger1X = hand.index_finger_tip ? hand.index_finger_tip.x : 0;
    let finger1Y = hand.index_finger_tip ? hand.index_finger_tip.y : 0;
    let finger2X = hand.index_finger_dip ? hand.index_finger_dip.x : 0;
    let finger2Y = hand.index_finger_dip ? hand.index_finger_dip.y : 0;
    let finger3X = hand.index_finger_pip ? hand.index_finger_pip.x : 0;
    let finger3Y = hand.index_finger_pip ? hand.index_finger_pip.y : 0;
    let finger4X = hand.index_finger_mcp ? hand.index_finger_mcp.x : 0;
    let finger4Y = hand.index_finger_mcp ? hand.index_finger_mcp.y : 0;

    // Stamp dropped image at index finger tip using brushSize!
    if (enableMosaic && userImg) {
      drawBuffer.image(userImg, finger1X, finger1Y, brushSize, brushSize);
    }

    // Middle finger joints
    let finger5X = hand.middle_finger_tip ? hand.middle_finger_tip.x : 0;
    let finger5Y = hand.middle_finger_tip ? hand.middle_finger_tip.y : 0;
    let finger6X = hand.middle_finger_dip ? hand.middle_finger_dip.x : 0;
    let finger6Y = hand.middle_finger_dip ? hand.middle_finger_dip.y : 0;
    let finger7X = hand.middle_finger_pip ? hand.middle_finger_pip.x : 0;
    let finger7Y = hand.middle_finger_pip ? hand.middle_finger_pip.y : 0;
    let finger8X = hand.middle_finger_mcp ? hand.middle_finger_mcp.x : 0;
    let finger8Y = hand.middle_finger_mcp ? hand.middle_finger_mcp.y : 0;

    // Ring finger joints
    let finger9X = hand.ring_finger_tip ? hand.ring_finger_tip.x : 0;
    let finger9Y = hand.ring_finger_tip ? hand.ring_finger_tip.y : 0;
    let finger10X = hand.ring_finger_dip ? hand.ring_finger_dip.x : 0;
    let finger10Y = hand.ring_finger_dip ? hand.ring_finger_dip.y : 0;
    let finger11X = hand.ring_finger_pip ? hand.ring_finger_pip.x : 0;
    let finger11Y = hand.ring_finger_pip ? hand.ring_finger_pip.y : 0;
    let finger12X = hand.ring_finger_mcp ? hand.ring_finger_mcp.x : 0;
    let finger12Y = hand.ring_finger_mcp ? hand.ring_finger_mcp.y : 0;

    // Pinky joints
    let pinkyX1 = hand.pinky_finger_tip ? hand.pinky_finger_tip.x : (hand.pinky_tip ? hand.pinky_tip.x : 0);
    let pinkyY1 = hand.pinky_finger_tip ? hand.pinky_finger_tip.y : (hand.pinky_tip ? hand.pinky_tip.y : 0);
    let pinkyX2 = hand.pinky_finger_dip ? hand.pinky_finger_dip.x : 0;
    let pinkyY2 = hand.pinky_finger_dip ? hand.pinky_finger_dip.y : 0;

    // Thumb joints
    let thumbX1 = hand.thumb_tip ? hand.thumb_tip.x : 0;
    let thumbY1 = hand.thumb_tip ? hand.thumb_tip.y : 0;
    let thumbX2 = hand.thumb_ip ? hand.thumb_ip.x : thumbX1;
    let thumbY2 = hand.thumb_ip ? hand.thumb_ip.y : thumbY1;

    push();
    noStroke();
    fill(255, 0, 0);   circle(finger1X, finger1Y, 18);
    fill(255, 0, 0);   circle(finger2X, finger2Y, 18);  
    fill(255, 0, 255); circle(finger3X, finger3Y, 18);  
    fill(0, 255, 255); circle(finger4X, finger4Y, 18);

    fill(255, 255, 0); circle(finger5X, finger5Y, 18);
    fill(255, 0, 0);   circle(finger6X, finger6Y, 18);  
    fill(255, 0, 255); circle(finger7X, finger7Y, 18);  
    fill(0, 255, 0);   circle(finger8X, finger8Y, 18);

    fill(0, 255, 0);   circle(finger9X, finger9Y, 18);
    fill(255, 0, 0);   circle(finger10X, finger10Y, 18);  
    fill(255, 0, 255); circle(finger11X, finger11Y, 18);  
    fill(0, 255, 255); circle(finger12X, finger12Y, 18);

    fill(0, 255, 0);   circle(pinkyX1, pinkyY1, 18);
    fill(255, 0, 0);   circle(pinkyX2, pinkyY2, 18);
    fill(255, 0, 0);   circle(thumbX1, thumbY1, 20);
    fill(255, 0, 0);   circle(thumbX2, thumbY2, 20);
    pop();
  }
}

// Your original 3 gestures using joint distances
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

    // GESTURE 1: Thumb + Middle Finger Touch (< 35px)
    if (dist(middleFingerX, middleFingerY, thumbX1, thumbY1) < 35) {
      selectAnswer(0);
    }
    // GESTURE 2: Peace Sign Fold (Thumb + Ring Finger PIP < 35px)
    else if (dist(ringX1, ringY1, thumbX1, thumbY1) < 35) {
      selectAnswer(1);
    }
    // GESTURE 3: Number Three (Thumb touching Pinky Tip or DIP < 35px)
    else if (dist(thumbX1, thumbY1, pinkyX1, pinkyY1) < 35 || dist(thumbX1, thumbY1, pinkyX2, pinkyY2) < 35) {
      selectAnswer(2);
    }
  }
}

// Answer selection handler
function selectAnswer(optionIndex) {
  let selectedScore = questions[currentQuestion].options[optionIndex].score;
  weirdnessScore += selectedScore;
  lastGestureTime = millis();

  if (selectedScore < 20) {
    state = 'MOSAIC_DRAW';
  } else {
    advanceQuestion();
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
  push();
  textAlign(CENTER, CENTER);
  textSize(32);

  if (weirdnessScore < 30) {
    fill(255, 50, 100);
    text("TOO BORING! DRESS WEIRDER!", width / 2, height / 2 - 30);
  } else {
    fill(0, 255, 150);
    text("WEIRD ENOUGH! OUTFIT APPROVED!", width / 2, height / 2 - 30);
  }

  fill(255);
  textSize(20);
  text("Final Score: " + weirdnessScore, width / 2, height / 2 + 20);
  textSize(16);
  text("Press 'R' to restart", width / 2, height / 2 + 70);
  pop();
}

function gotHands(results) {
  hands = results;
}

// Keyboard controls per state + UP/DOWN brush controls
function keyPressed() {
  if (state === 'QUIZ') {
    if (key === '1') selectAnswer(0);
    if (key === '2') selectAnswer(1);
    if (key === '3') selectAnswer(2);
  } else if (state === 'MOSAIC_DRAW') {
    if (key === ' ') advanceQuestion();
    if (key === 'c' || key === 'C') drawBuffer.clear();

    // Brush size controls
    if (keyCode === UP_ARROW) {
      brushSize = min(brushSize + 10, 200); // Max brush size 200px
    } else if (keyCode === DOWN_ARROW) {
      brushSize = max(brushSize - 10, 10);  // Min brush size 10px
    }
  } else if (state === 'RESULT') {
    if (key === 'r' || key === 'R') {
      currentQuestion = 0;
      weirdnessScore = 0;
      drawBuffer.clear();
      state = 'QUIZ';
    }
  }
}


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
