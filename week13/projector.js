let ctrlPts = [];
let selectedPt = null;
let calibrating = true;
let mirrorMode = false;
let texGraphic;
let loadedCompilation = null;
let currentScore = 0;

class FlowParticle {
  constructor(w, h) {
    this.w = w;
    this.h = h;
    this.pos = createVector(random(w), random(h));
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

  follow(vectors, scl, cols) {
    let x = constrain(floor(this.pos.x / scl), 0, cols - 1);
    let y = constrain(floor(this.pos.y / scl), 0, cols - 1);
    let index = x + y * cols;
    let force = vectors[index];
    if (force) {
      this.applyForce(force);
    }
  }

  applyForce(force) {
    this.acc.add(force);
  }

  show(pg, hueVal, satVal, brtVal, alphVal, strokeW) {
    pg.stroke(hueVal, satVal, brtVal, alphVal);
    pg.strokeWeight(strokeW);
    pg.line(this.pos.x, this.pos.y, this.prevPos.x, this.prevPos.y);
    this.updatePrev();
  }

  updatePrev() {
    this.prevPos.x = this.pos.x;
    this.prevPos.y = this.pos.y;
  }

  edges() {
    if (this.pos.x > this.w) {
      this.pos.x = 0;
      this.updatePrev();
    }
    if (this.pos.x < 0) {
      this.pos.x = this.w;
      this.updatePrev();
    }
    if (this.pos.y > this.h) {
      this.pos.y = 0;
      this.updatePrev();
    }
    if (this.pos.y < 0) {
      this.pos.y = this.h;
      this.updatePrev();
    }
  }
}

let colorInc = 0.5;
let sat = 100;
let brt = 100;
let alph = 18;
let numbPart = 300;
let partStroke = 1.4;
let angMult = 25;
let angTurn = 1;
let zOffInc = 0.0003;
let inc = 0.1;
let scl = 10;
let cols, rows;
let zoff = 0;
let particles = [];
let flowfield = [];
let hu = 0;
let flowActive = true;

const mapperChannel = new BroadcastChannel("dress-weirder-mapper");

mapperChannel.onmessage = (event) => {
  if (event.data && event.data.type === "FINAL_DRESS_FORM") {
    if (typeof event.data.score === "number") {
      applyScoreTier(event.data.score);
    }
    loadImage(event.data.image, (img) => {
      loadedCompilation = img;
      resetTextureWithMosaic();
    });
  }
};

function applyScoreTier(score) {
  currentScore = score;
  if (score > 150) {
    angMult = 25;
    angTurn = 1;
    sat = 100;
    brt = 100;
    alph = 22;
  } else if (score >= 100) {
    angMult = 0.1;
    angTurn = 0.78;
    sat = 100;
    brt = 100;
    alph = 20;
  } else {
    angMult = 0.1;
    angTurn = 0.78;
    sat = 0;
    brt = 85;
    alph = 18;
  }
}

function setup() {
  pixelDensity(1);
  let c = createCanvas(windowWidth, windowHeight, WEBGL);
  c.drop(gotDroppedFile);
  textureMode(NORMAL);

  texGraphic = createGraphics(360, 360);
  texGraphic.pixelDensity(1);
  texGraphic.colorMode(HSB, 359, 100, 100, 100);

  cols = floor(texGraphic.width / scl);
  rows = floor(texGraphic.height / scl);
  flowfield = new Array(cols * rows);

  for (let i = 0; i < numbPart; i++) {
    particles[i] = new FlowParticle(texGraphic.width, texGraphic.height);
  }

  initBezierGrid();
  loadSavedGrid();
  loadSavedState();
}

function gotDroppedFile(file) {
  if (file.type === "image") {
    loadImage(file.data, (img) => {
      loadedCompilation = img;
      resetTextureWithMosaic();
    });
  }
}

function loadSavedState() {
  try {
    let savedScore = localStorage.getItem("dress_weirder_latest_score");
    if (savedScore !== null) {
      applyScoreTier(Number(savedScore));
    } else {
      applyScoreTier(200);
    }

    let savedData = localStorage.getItem("dress_weirder_latest_mosaic");
    if (savedData) {
      loadImage(savedData, (img) => {
        loadedCompilation = img;
        resetTextureWithMosaic();
      });
    } else {
      resetTextureWithMosaic();
    }
  } catch (e) {
    applyScoreTier(200);
    resetTextureWithMosaic();
  }
}

function initBezierGrid() {
  ctrlPts = [];
  let size = min(width, height) * 0.55;
  let half = size / 2;
  for (let row = 0; row < 4; row++) {
    let r = [];
    for (let col = 0; col < 4; col++) {
      let x = map(col, 0, 3, -half, half);
      let y = map(row, 0, 3, -half, half);
      r.push({ x, y });
    }
    ctrlPts.push(r);
  }
}

function loadSavedGrid() {
  try {
    let raw = localStorage.getItem("dress_form_bezier_grid");
    if (raw) {
      let parsed = JSON.parse(raw);
      if (parsed && parsed.length === 4) {
        ctrlPts = parsed;
      }
    }
  } catch (e) {}
}

function resetTextureWithMosaic() {
  texGraphic.push();
  texGraphic.colorMode(RGB, 255);
  texGraphic.background(0);
  if (loadedCompilation) {
    if (mirrorMode) {
      texGraphic.translate(texGraphic.width, 0);
      texGraphic.scale(-1, 1);
    }
    texGraphic.image(loadedCompilation, 0, 0, texGraphic.width, texGraphic.height);
  } else {
    texGraphic.stroke(0, 255, 255);
    texGraphic.strokeWeight(2);
    texGraphic.noFill();
    texGraphic.rect(4, 4, texGraphic.width - 8, texGraphic.height - 8);
  }
  texGraphic.pop();
  texGraphic.colorMode(HSB, 359, 100, 100, 100);

  for (let i = 0; i < particles.length; i++) {
    particles[i].pos.set(random(texGraphic.width), random(texGraphic.height));
    particles[i].updatePrev();
  }
}

function stepFlowField() {
  let yoff = 0;
  for (let y = 0; y < rows; y++) {
    let xoff = 0;
    for (let x = 0; x < cols; x++) {
      let index = x + y * cols;
      let angle = noise(xoff, yoff, zoff) * angMult + angTurn;
      let v = p5.Vector.fromAngle(angle);
      v.setMag(1);
      flowfield[index] = v;
      xoff += inc;
    }
    yoff += inc;
    zoff += zOffInc;
  }

  for (let i = 0; i < particles.length; i++) {
    particles[i].follow(flowfield, scl, cols);
    particles[i].update();
    particles[i].edges();
    particles[i].show(texGraphic, hu, sat, brt, alph, partStroke);
  }

  if (sat > 0) {
    hu += colorInc;
    if (hu > 359) {
      hu = 0;
    }
  }
}

function bernstein(i, t) {
  let inv = 1 - t;
  if (i === 0) return inv * inv * inv;
  if (i === 1) return 3 * t * inv * inv;
  if (i === 2) return 3 * t * t * inv;
  return t * t * t;
}

function evalBezierPatch(u, v) {
  let x = 0;
  let y = 0;
  for (let row = 0; row < 4; row++) {
    let bv = bernstein(row, v);
    for (let col = 0; col < 4; col++) {
      let bu = bernstein(col, u);
      let w = bu * bv;
      x += ctrlPts[row][col].x * w;
      y += ctrlPts[row][col].y * w;
    }
  }
  return { x, y };
}

function draw() {
  background(0);

  if (flowActive) {
    stepFlowField();
  }

  noStroke();
  texture(texGraphic);

  let steps = 10;
  for (let row = 0; row < steps; row++) {
    let v0 = row / steps;
    let v1 = (row + 1) / steps;
    beginShape(TRIANGLE_STRIP);
    for (let col = 0; col <= steps; col++) {
      let u = col / steps;
      let p0 = evalBezierPatch(u, v0);
      let p1 = evalBezierPatch(u, v1);
      vertex(p0.x, p0.y, 0, u, v0);
      vertex(p1.x, p1.y, 0, u, v1);
    }
    endShape();
  }

  if (calibrating) {
    drawCalibrationHandles();
  }
}

function drawCalibrationHandles() {
  stroke(255, 0, 255, 160);
  strokeWeight(1.5);
  noFill();
  for (let row = 0; row < 4; row++) {
    beginShape();
    for (let col = 0; col < 4; col++) {
      vertex(ctrlPts[row][col].x, ctrlPts[row][col].y, 1);
    }
    endShape();
  }
  for (let col = 0; col < 4; col++) {
    beginShape();
    for (let row = 0; row < 4; row++) {
      vertex(ctrlPts[row][col].x, ctrlPts[row][col].y, 1);
    }
    endShape();
  }

  noStroke();
  for (let row = 0; row < 4; row++) {
    for (let col = 0; col < 4; col++) {
      let pt = ctrlPts[row][col];
      let isCorner = (row === 0 || row === 3) && (col === 0 || col === 3);
      fill(isCorner ? color(0, 255, 255) : color(255, 0, 255));
      circle(pt.x, pt.y, isCorner ? 16 : 11);
    }
  }
}

function mousePressed() {
  if (!calibrating) return;
  let mx = mouseX - width / 2;
  let my = mouseY - height / 2;
  let bestDist = 24;
  selectedPt = null;

  for (let row = 0; row < 4; row++) {
    for (let col = 0; col < 4; col++) {
      let pt = ctrlPts[row][col];
      let d = dist(mx, my, pt.x, pt.y);
      if (d < bestDist) {
        bestDist = d;
        selectedPt = pt;
      }
    }
  }
}

function mouseDragged() {
  if (calibrating && selectedPt) {
    selectedPt.x = mouseX - width / 2;
    selectedPt.y = mouseY - height / 2;
  }
}

function mouseReleased() {
  selectedPt = null;
}

function keyPressed() {
  if (key === "c" || key === "C") {
    calibrating = !calibrating;
  } else if (key === " ") {
    flowActive = !flowActive;
  } else if (key === "1") {
    applyScoreTier(200);
    resetTextureWithMosaic();
  } else if (key === "2") {
    applyScoreTier(120);
    resetTextureWithMosaic();
  } else if (key === "3") {
    applyScoreTier(50);
    resetTextureWithMosaic();
  } else if (key === "m" || key === "M") {
    mirrorMode = !mirrorMode;
    resetTextureWithMosaic();
  } else if (key === "s" || key === "S") {
    localStorage.setItem("dress_form_bezier_grid", JSON.stringify(ctrlPts));
  } else if (key === "r" || key === "R") {
    localStorage.removeItem("dress_form_bezier_grid");
    initBezierGrid();
    resetTextureWithMosaic();
  } else if (key === "f" || key === "F") {
    fullscreen(!fullscreen());
  }
}

function windowResized() {
  resizeCanvas(windowWidth, windowHeight);
}