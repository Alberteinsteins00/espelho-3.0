const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

// Espelhos
const mirrors = [
  { x1: 300, y1: 300, x2: 500, y2: 300 }, // espelho horizontal
];

// Ponto de origem do feixe
const laserStart = { x: 100, y: 500, angle: -45 };

// Função para desenhar os espelhos
function drawMirrors() {
  ctx.strokeStyle = "#00f";
  ctx.lineWidth = 4;
  mirrors.forEach(m => {
    ctx.beginPath();
    ctx.moveTo(m.x1, m.y1);
    ctx.lineTo(m.x2, m.y2);
    ctx.stroke();
  });
}

// Função para refletir o raio
function reflectRay(rayX, rayY, angle, depth = 1) {
  if (depth > 3) return; // Limita reflexões

  // Converte o ângulo para radianos
  const rad = angle * Math.PI / 180;
  const rayLength = 1000;
  const endX = rayX + Math.cos(rad) * rayLength;
  const endY = rayY + Math.sin(rad) * rayLength;

  // Desenha o feixe
  ctx.strokeStyle = "red";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(rayX, rayY);
  ctx.lineTo(endX, endY);
  ctx.stroke();

  // Detecta colisão com espelho (simplificado)
  for (const mirror of mirrors) {
    const mx1 = mirror.x1, my1 = mirror.y1;
    const mx2 = mirror.x2, my2 = mirror.y2;

    // Fórmula de interseção de linhas
    const den = (mx1 - mx2) * (rayY - endY) - (my1 - my2) * (rayX - endX);
    if (den === 0) continue;

    const t = ((mx1 - rayX) * (rayY - endY) - (my1 - rayY) * (rayX - endX)) / den;
    const u = -((mx1 - mx2) * (my1 - rayY) - (my1 - my2) * (mx1 - rayX)) / den;

    if (t > 0 && t < 1 && u > 0 && u < 1) {
      // Colisão! Refletir

      // Ângulo do espelho
      const mirrorAngle = Math.atan2(my2 - my1, mx2 - mx1) * 180 / Math.PI;
      const incidence = angle - mirrorAngle;
      const reflection = mirrorAngle - incidence;

      // Ponto de colisão
      const hitX = rayX + Math.cos(rad) * rayLength * u;
      const hitY = rayY + Math.sin(rad) * rayLength * u;

      // Chama a próxima reflexão
      reflectRay(hitX, hitY, reflection, depth + 1);
      return;
    }
  }
}

function draw() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  drawMirrors();
  reflectRay(laserStart.x, laserStart.y, laserStart.angle);
}

draw();
