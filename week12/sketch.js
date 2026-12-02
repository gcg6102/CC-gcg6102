
// Variable for the Image Classifier
let classifier;
// Teachable Machine shareable URL (or local model path)
let imageModelURL = 'https://teachablemachine.withgoogle.com/models/MA_caYZgB/';

let video;
let label = "Model loading...";

// In p5.js v2, setup is declared async (no preload needed!)
async function setup() {
  createCanvas(640, 480);

  // Load Teachable Machine model asynchronously with await
  classifier = await ml5.imageClassifier(imageModelURL);

  // Access webcam video feed and flip horizontally automatically
  video = createCapture(VIDEO, { flipped: true });
  video.size(640, 480);
  video.hide();

  // Start continuous classification on the video stream
  classifier.classifyStart(video, gotResult);
}

function draw() {
  background(0);

  // Draw current live webcam frame
  image(video, 0, 0, width, height);

  // Dark banner for text readability
  noStroke();
  fill(0, 180);
  rect(0, height - 50, width, 50);

  // Render top prediction label
  fill(255);
  textSize(22);
  textAlign(CENTER, CENTER);
  text(label, width / 2, height - 25);
}

// Callback triggered whenever new results arrive
function gotResult(results) {
  if (results && results.length > 0) {
    label = results.label;
  }
}



/*
// Variable for the Image Classifier
let classifier;
// Teachable Machine shareable model URL
let imageModelURL = "https://teachablemachine.withgoogle.com/models/MA_caYZgB/";

// Variable to store webcam feed
let video;
// Variable for displaying the results on the canvas
let label = "Model is loading...";

// We use an async setup function in p5.js v2!
async function setup() {
  // Load the Teachable Machine model asynchronously with await
  classifier = await ml5.imageClassifier(imageModelURL);

  createCanvas(800, 600);

  // Create the webcam video feed and hide raw HTML element
  video = createCapture(VIDEO, { flipped: true });
  video.size(800, 600);
  video.hide();

  // Start continuous classification on the video stream
  classifier.classifyStart(video, gotResult);

  textSize(32);
}

function draw() {
  // Draw the current video frame on the canvas
  image(video, 0, 0);

  // Draw a styled header banner for text readability
  noStroke();
  fill(0, 180);
  rect(0, 0, width, 60);

  // Print the current classification label
  fill('magenta');
  text(label, 20, 40);
}

// Callback function triggered when classification results arrive
function gotResult(results) {
  if (results && results.length > 0) {
    label = "Label: " + results.label;
  }
}

*/
/*
  // Classifier Variable
  let classifier;
  // Model URL
  let imageModelURL = 'https://teachablemachine.withgoogle.com/models/MA_caYZgB/';
  
  // Video
  let video;
  let flippedVideo;
  // To store the classification
  let label = "";

  // Load the model first
  function preload() {
    classifier = ml5.imageClassifier(imageModelURL + 'model.json');
  }

  function setup() {
    createCanvas(320, 260);
    // Create the video
    video = createCapture(VIDEO);
    video.size(320, 240);
    video.hide();

    flippedVideo = ml5.flipImage(video);
    // Start classifying
    classifyVideo();
  }

  function draw() {
    background(0);
    // Draw the video
    image(flippedVideo, 0, 0);

    // Draw the label
    fill(255);
    textSize(16);
    textAlign(CENTER);
    text(label, width / 2, height - 4);
  }

  // Get a prediction for the current video frame
  function classifyVideo() {
    flippedVideo = ml5.flipImage(video)
    classifier.classify(flippedVideo, gotResult);
    flippedVideo.remove();

  }

  // When we get a result
  function gotResult(error, results) {
    // If there is an error
    if (error) {
      console.error(error);
      return;
    }
    // The results are in an array ordered by confidence.
    // console.log(results[0]);
    label = results[0].label;
    // Classifiy again!
    classifyVideo();
  }
*/