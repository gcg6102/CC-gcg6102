/*
 * 👋 Hello! This is an ml5.js example made and shared with ❤️.
 * Learn more about the ml5.js project: https://ml5js.org/
 * ml5.js license and Code of Conduct: https://github.com/ml5js/ml5-next-gen/blob/main/LICENSE.md
 *
 * This example demonstrates the detectStart and detectStop API of ml5.handPose.
 */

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
*/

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
