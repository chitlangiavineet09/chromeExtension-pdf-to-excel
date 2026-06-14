// Simple script to generate placeholder PNG icons for Chrome extension
// Uses Node.js built-in modules to create minimal valid PNG files

const fs = require('fs');
const path = require('path');

// Minimal valid PNG data for a solid color square
// This is a 1x1 blue pixel PNG, which we'll scale conceptually
function createMinimalPNG(size, color = [59, 130, 246]) { // Blue color (rgb(59, 130, 246))
  // For simplicity, we'll create a base64-encoded minimal PNG
  // This is a valid 1x1 PNG that browsers will scale
  const png1x1 = Buffer.from(
    'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==',
    'base64'
  );
  
  // For actual sized icons, we need a proper PNG library
  // But for now, let's create a simple colored square using a different approach
  // We'll use a library or create a proper PNG
  
  return png1x1;
}

// Actually, let's use a simpler approach - create a script that uses canvas or sharp
// But for immediate fix, let's create a Node script that generates proper PNGs

async function generateIcons() {
  try {
    // Try to use sharp if available, otherwise fall back to canvas
    let sharp;
    try {
      sharp = require('sharp');
    } catch (e) {
      console.log('Sharp not available, trying canvas...');
      const { createCanvas } = require('canvas');
      const iconsDir = path.join(__dirname, '..', 'icons');
      
      // Ensure icons directory exists
      if (!fs.existsSync(iconsDir)) {
        fs.mkdirSync(iconsDir, { recursive: true });
      }
      
      // Create icons with canvas
      const sizes = [16, 48, 128];
      for (const size of sizes) {
        const canvas = createCanvas(size, size);
        const ctx = canvas.getContext('2d');
        
        // Draw blue background
        ctx.fillStyle = '#3B82F6'; // Blue-600
        ctx.fillRect(0, 0, size, size);
        
        // Draw white "Z" letter
        ctx.fillStyle = '#FFFFFF';
        ctx.font = `bold ${size * 0.6}px Arial`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('Z', size / 2, size / 2);
        
        // Save as PNG
        const buffer = canvas.toBuffer('image/png');
        fs.writeFileSync(path.join(iconsDir, `icon${size}.png`), buffer);
        console.log(`Created icon${size}.png`);
      }
      return;
    }
    
    // Use sharp if available
    const iconsDir = path.join(__dirname, '..', 'icons');
    if (!fs.existsSync(iconsDir)) {
      fs.mkdirSync(iconsDir, { recursive: true });
    }
    
    const sizes = [16, 48, 128];
    const svg = `
      <svg width="128" height="128" xmlns="http://www.w3.org/2000/svg">
        <rect width="128" height="128" fill="#3B82F6"/>
        <text x="64" y="90" font-family="Arial" font-size="80" font-weight="bold" fill="white" text-anchor="middle">Z</text>
      </svg>
    `;
    
    for (const size of sizes) {
      await sharp(Buffer.from(svg))
        .resize(size, size)
        .png()
        .toFile(path.join(iconsDir, `icon${size}.png`));
      console.log(`Created icon${size}.png`);
    }
  } catch (error) {
    console.error('Error generating icons:', error);
    console.log('\nFalling back to creating minimal placeholder icons...');
    
    // Fallback: Create minimal valid PNG files
    const iconsDir = path.join(__dirname, '..', 'icons');
    if (!fs.existsSync(iconsDir)) {
      fs.mkdirSync(iconsDir, { recursive: true });
    }
    
    // Create a minimal 1x1 blue PNG (browsers will scale it)
    const minimalPNG = Buffer.from(
      'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==',
      'base64'
    );
    
    const sizes = [16, 48, 128];
    for (const size of sizes) {
      fs.writeFileSync(path.join(iconsDir, `icon${size}.png`), minimalPNG);
      console.log(`Created placeholder icon${size}.png`);
    }
  }
}

generateIcons();
