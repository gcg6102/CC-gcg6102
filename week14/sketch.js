//scribble p5.js library to have scribble drawings
//hatch, fill, spline, brush
//https://p5-brush.cargo.site//
//you can do this with images https://p5-brush.cargo.site/example-4-tip-my-face
//vectors the nature of code: https://natureofcode.com/vectors/
//might need to move 3js to move over and do ar, vr, and 3d stuff
//a vector is a data type with pieces of information to give you info about soemthing's position or the velocity or acceleration

//particle array 3d particle sinto an array to simulate smoke, fire, fluids, natural phenomenon used the flocking patterns fo birds in the jurassic park movie
//changing the velocity, vector for the mouse, normalizing it, scaling it, acceleration
//flow field is the way things move inside of a space
//WEBGL graphic language 
//specularMtarial light on the book it's white and kidna shiny
//vs ambient material is textured light anf color of thign sitself going to reflect a certain light off a circle
//tranlating hwo something looks in 3D spacegit push -u origin main

// ── Responsive canvas ────────────────────────────────────────────────────────
// Fits the canvas to the browser window while preserving its aspect ratio.
function adjustCanvas(id) {
    let canvas = document.getElementById(id);
    canvas.style.maxWidth   = "100vw";
    canvas.style.maxHeight  = "100vh";
    canvas.style.width      = "auto";
    canvas.style.height     = "auto";
    canvas.style.objectFit  = "contain";
}

//////////////////////////////////////////////////
// The example really starts here

let palette = ["#7b4800", "#002185", "#003c32", "#fcd300", "#ff2702", "#6b9404"]

async function setup () {
  
    // p5.brush requires a WEBGL canvas.
    let c = createCanvas(1500, 1500, WEBGL);
    c.id("main");
    adjustCanvas("main");
  
    angleMode(DEGREES)
    background("#fffceb")
    translate(-width/2,-height/2)
  
    brush.load()
  
    // Add our custom brush
    await brush.add("MathaDItherASCIIAngelScreenshot", {
        type: "image",  
        weight: 90,        
        scatter: 5,            
        opacity: 175,        
        spacing: 50,                   
        pressure: [0.5,1.2],
        image: {
            src: "./brush_tips/MathaDItherASCIIAngelScreenshot.PNGjpgzzz",
        },
        rotate: "natural",
    })

    // Activate the flowfield we're going to use
    brush.field("seabed")
    
    // Activate the new face brush
   
    for (let i = 0; i < 3; i++) {
      brush.set("face_brush", random(palette),random(1,3))
      
      // Draw circle in x,y
      let x = random(width)
      let y = random(height)
      brush.circle(x, y, 500)
      
      for (let j = 0; j < 10; j++) {
        brush.set("charcoal",random(palette),2)
        brush.flowLine(x,y,500,36 * j)
      }
    }
}