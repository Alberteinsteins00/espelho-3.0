(function(){
  if(typeof THREE === 'undefined') return console.warn('Three.js não presente');
  var container = document.getElementById('threeContainer');
  var scene = new THREE.Scene();
  var camera = new THREE.PerspectiveCamera(60, 800/600, 0.1, 1000);
  var renderer = new THREE.WebGLRenderer({antialias:true, alpha:true});
  // use container size so canvas matches layout
  function setRendererSize(){
    var w = container.clientWidth || 800;
    var h = container.clientHeight || 600;
    renderer.setSize(w,h);
    camera.aspect = w/h; camera.updateProjectionMatrix();
  }
  setRendererSize();
  renderer.setClearColor(0x000000, 0);
  container.appendChild(renderer.domElement);

  camera.position.set(0, 6, 12);
  camera.lookAt(0,1,0);

  var ambient = new THREE.AmbientLight(0xffffff, 0.6); scene.add(ambient);
  var dir = new THREE.DirectionalLight(0xffffff,0.6); dir.position.set(1,2,1); scene.add(dir);

  // chão
  var ground = new THREE.Mesh(new THREE.PlaneGeometry(60,30), new THREE.MeshStandardMaterial({color:0x111217, roughness:0.9}));
  ground.rotation.x = -Math.PI/2; ground.position.y = 0; scene.add(ground);

  // emissor (player) - um pequeno cubo com ponto de luz
  var emitter = new THREE.Mesh(new THREE.BoxGeometry(0.6,0.6,0.6), new THREE.MeshStandardMaterial({color:0xffcc33}));
  emitter.position.set(-8,0.3,0); scene.add(emitter);

  var lightPoint = new THREE.Mesh(new THREE.SphereGeometry(0.12,8,8), new THREE.MeshBasicMaterial({color:0xffeeaa}));
  scene.add(lightPoint);

  // fase / espelhos (serão preenchidos por spawnPhase)
  var mirrorGeom = new THREE.PlaneGeometry(4,4);
  var mirrorMat = new THREE.MeshStandardMaterial({color:0x99bbff, metalness:0.8, roughness:0.05, opacity:0.95, transparent:true});
  var mirrors = [];

  // alvo
  var target = new THREE.Mesh(new THREE.CylinderGeometry(0.6,0.6,1,16), new THREE.MeshStandardMaterial({color:0x44ff88}));
  target.position.set(12,0.5,0); scene.add(target);

  // visual do raio (linha)
  var rayMat = new THREE.LineBasicMaterial({color:0xffee88});
  var rayGeom = new THREE.BufferGeometry();
  var maxPoints = 4;
  var positions = new Float32Array(maxPoints*3);
  rayGeom.setAttribute('position', new THREE.BufferAttribute(positions,3));
  var rayLine = new THREE.Line(rayGeom, rayMat); scene.add(rayLine);

  var mirrorAngle = 0; // angle for active mirror
  var dragging = false;
  var activeMirrorIndex = 0;
  var phase = 1;
  var maxPhases = 5;
  var score = 0;

  function updateRay(){
    // calcula reflexão 2D aproximada no plano XZ (ignorando Y para simplicidade)
    var src = new THREE.Vector3().copy(emitter.position);
    // pontos da linha (sempre iniciar como array vazio)
    var pts = [];
    // dirigir para frente no eixo +X
    var dir = new THREE.Vector3(1,0,0).applyAxisAngle(new THREE.Vector3(0,1,0), 0); // base
    // calcular interseção com plano do espelho
    // usar o espelho ativo
    var m = mirrors[activeMirrorIndex];
    if(!m) {
      // nenhum espelho -> desenha linha reta pra frente
      var far = new THREE.Vector3(src.x+40, src.y, src.z);
      pts.push(src.x, src.y+0.15, src.z);
      pts.push(far.x, far.y+0.15, far.z);
      // atualizar geometry e voltar
      var arr2 = rayLine.geometry.attributes.position.array;
      for(var i2=0;i2<maxPoints*3;i2++){ arr2[i2]=0; }
      for(var i2=0;i2<Math.min(maxPoints, Math.floor(pts.length/3)); i2++){
        arr2[i2*3+0]=pts[i2*3+0]; arr2[i2*3+1]=pts[i2*3+1]; arr2[i2*3+2]=pts[i2*3+2];
      }
      rayLine.geometry.attributes.position.needsUpdate = true;
      return;
    }
    var plane = new THREE.Plane();
    plane.setFromNormalAndCoplanarPoint(new THREE.Vector3(Math.sin(m.userData.angle),0,Math.cos(m.userData.angle)), m.position);

    var ray = new THREE.Ray(src, new THREE.Vector3(1,0,0));
    var intersect = new THREE.Vector3();
    var hit = ray.intersectPlane(plane, intersect);
    var pts = [];
    pts.push(src.x, src.y+0.15, src.z);
    if(hit){
      // refletir direção sobre a normal
      var normal = plane.normal.clone();
      var inDir = new THREE.Vector3(1,0,0);
      var refl = inDir.clone().reflect(normal).normalize();
      // ponto final estendido
  var far = new THREE.Vector3().copy(hit).add(refl.clone().multiplyScalar(40));
      pts.push(hit.x, hit.y+0.15, hit.z);
      pts.push(far.x, far.y+0.15, far.z);

      // checar colisão com alvo (aprox no plano XZ)
      var toTarget = new THREE.Vector3().subVectors(target.position, hit);
      var proj = toTarget.dot(refl);
      if(proj > 0){
        var perp = new THREE.Vector3().copy(toTarget).sub(refl.clone().multiplyScalar(proj));
        if(perp.length() < 0.8){
          // atingiu alvo
          onHitTarget();
        }
      }
    } else {
      // se nao acertou o espelho, desenha linha reta
      var far = new THREE.Vector3(src.x+40, src.y, src.z);
      pts.push(far.x, far.y+0.15, far.z);
    }

    // atualizar geometry
    var arr = rayLine.geometry.attributes.position.array;
    for(var i=0;i<maxPoints*3;i++){ arr[i]=0; }
    for(var i=0;i<Math.min(maxPoints, Math.floor(pts.length/3)); i++){
      arr[i*3+0]=pts[i*3+0]; arr[i*3+1]=pts[i*3+1]; arr[i*3+2]=pts[i*3+2];
    }
    rayLine.geometry.attributes.position.needsUpdate = true;
  }

  function onHitTarget(){
    showMessage('Alvo atingido!');
    score += 100 * phase;
    updateHUD();
    // avançar fase
    phase++;
    if(phase > maxPhases){ showMessage('Você completou todas as fases!'); }
    else { spawnPhase(phase); }
  }

  function updateHUD(){
    var s = document.getElementById('score'); if(s) s.textContent = 'Pontuação: ' + score;
    var p = document.getElementById('phase'); if(p) p.textContent = 'Fase: ' + phase;
  }

  function showMessage(t){ console.log(t); }

  function animate(){ requestAnimationFrame(animate); renderer.render(scene,camera); }
  animate();

  // keep ray and light point updated each frame
  // update animation loop to also refresh the beam and light position
  (function frameLoop(){
    requestAnimationFrame(frameLoop);
    // position small helper sphere on emitter
    lightPoint.position.copy(emitter.position).add(new THREE.Vector3(0,0.1,0));
    updateRay();
    renderer.render(scene,camera);
  })();

  // controles teclado: rotacionar espelho / trocar espelho ativo
  window.addEventListener('keydown', function(e){
    if(e.key === 'ArrowLeft'){ mirrorAngle -= 0.06; if(mirrors[activeMirrorIndex]){ mirrors[activeMirrorIndex].userData.angle = mirrorAngle; mirrors[activeMirrorIndex].rotation.y = mirrorAngle; } updateRay(); }
    if(e.key === 'ArrowRight'){ mirrorAngle += 0.06; if(mirrors[activeMirrorIndex]){ mirrors[activeMirrorIndex].userData.angle = mirrorAngle; mirrors[activeMirrorIndex].rotation.y = mirrorAngle; } updateRay(); }
    if(e.key === 'Tab'){ e.preventDefault(); // trocar espelho ativo
      activeMirrorIndex = (activeMirrorIndex + 1) % mirrors.length; if(mirrors[activeMirrorIndex]) mirrorAngle = mirrors[activeMirrorIndex].userData.angle || 0; }
  });
  // arrastar/posicionar/rotacionar espelhos via pointer (raycast)
  var raycaster = new THREE.Raycaster();
  var pointer = new THREE.Vector2();
  var draggingMirror = null;
  var dragOffset = new THREE.Vector3();

  renderer.domElement.addEventListener('pointerdown', function(e){
    var rect = renderer.domElement.getBoundingClientRect();
    pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera(pointer, camera);
    var intersects = raycaster.intersectObjects(mirrors);
    if(intersects.length > 0){
      draggingMirror = intersects[0].object;
      activeMirrorIndex = mirrors.indexOf(draggingMirror);
      mirrorAngle = draggingMirror.userData.angle || 0;
      // compute offset to keep relative position
      var plane = new THREE.Plane(new THREE.Vector3(0,1,0), 0);
      var intersectPoint = new THREE.Vector3();
      raycaster.ray.intersectPlane(plane, intersectPoint);
      dragOffset.subVectors(draggingMirror.position, intersectPoint);
    }
  });

  renderer.domElement.addEventListener('pointermove', function(e){
    if(!draggingMirror) return;
    var rect = renderer.domElement.getBoundingClientRect();
    pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera(pointer, camera);
    var plane = new THREE.Plane(new THREE.Vector3(0,1,0), 0);
    var intersectPoint = new THREE.Vector3();
    raycaster.ray.intersectPlane(plane, intersectPoint);
    // se shift estiver pressionado, rotacionar em vez de mover
    if(e.shiftKey){
      // calcular ângulo no plano XZ em relação ao eixo Z
      var dx = intersectPoint.x - draggingMirror.position.x;
      var dz = intersectPoint.z - draggingMirror.position.z;
      var ang = Math.atan2(dx, dz);
      draggingMirror.userData.angle = ang; draggingMirror.rotation.y = ang; mirrorAngle = ang;
    } else {
      draggingMirror.position.copy(intersectPoint).add(dragOffset);
    }
    updateRay();
  });

  window.addEventListener('pointerup', function(e){ draggingMirror = null; });

  // iniciar sincronização com mirror.js visual
  function syncMirrorVisual(){ var glass = document.querySelector('.mirror__glass'); if(glass){ glass.style.transform = 'rotateY(' + (-mirrorAngle*57.2958) + 'deg)'; } }
  setInterval(syncMirrorVisual,60);

  // spawna espelhos para cada fase
  function spawnPhase(p){
    // limpar espelhos antigos
    mirrors.forEach(function(mm){ scene.remove(mm); }); mirrors = [];
    var num = Math.min(1 + p, 4);
    for(var i=0;i<num;i++){
      var mm = new THREE.Mesh(mirrorGeom, mirrorMat);
      mm.position.set(-2 + i*4 + p, 1.8 + (i%2)*0.2, (i-1)*1.6);
      mm.userData = { angle: (i%2===0?0:Math.PI/6) };
      mm.rotation.y = mm.userData.angle;
      scene.add(mm); mirrors.push(mm);
    }
    // reposicionar alvo um pouco
    target.position.set(8 + p*2, 0.5, 0);
    activeMirrorIndex = 0; mirrorAngle = mirrors[0] ? mirrors[0].userData.angle : 0;
    updateRay();
    updateHUD();
  }

  // menu API simple (start/restart via menu.js)
  window.lightGame = {
    start:function(){ phase = 1; score = 0; spawnPhase(phase); updateHUD(); showMessage('Iniciando jogo'); },
    restart:function(){ phase = 1; score = 0; spawnPhase(phase); updateHUD(); showMessage('Reiniciando'); }
  };

  // primeira atualização do raio
  updateRay();

})();
