let current = null;

export function closeCamera() {
  current?.close();
}

export function openCamera(onPhoto) {
  closeCamera();
  const dialog = document.createElement('dialog');
  dialog.className = 'camera-dialog';
  dialog.setAttribute('aria-labelledby', 'camera-title');
  dialog.innerHTML = `<div class="section-heading"><h2 id="camera-title">Capture a biometry document</h2><button type="button" id="camera-close" aria-label="Close camera">×</button></div>
    <p>Keep the full document, eye labels and units in view. Camera images are processed locally; no audio is requested.</p>
    <p id="camera-status" role="status">Requesting camera permission…</p>
    <label class="field">Camera<select id="camera-device" aria-label="Camera device" disabled></select></label>
    <div class="camera-view"><video id="camera-video" autoplay muted playsinline></video><img id="camera-photo" alt="Captured document for review" hidden></div>
    <div class="camera-actions"><button id="camera-capture" class="primary" disabled>Capture photo</button><button id="camera-retake" hidden>Retake</button><button id="camera-use" class="primary" hidden>Use photo & extract</button></div>
    <p class="muted">If this browser cannot access the camera, close this window and use “Phone camera” or upload a photo.</p>`;
  document.body.append(dialog);
  const get = id => dialog.querySelector(`#camera-${id}`);
  const video = get('video'), photo = get('photo'), device = get('device'), status = get('status');
  let stream = null, generation = 0, closed = false, imageURL = null, captured = null;
  const stop = () => { stream?.getTracks().forEach(track => track.stop()); stream = null; video.srcObject = null; };
  const close = () => {
    if (closed) return;
    closed = true; generation++; stop();
    if (imageURL) URL.revokeObjectURL(imageURL);
    dialog.remove(); if (current?.dialog === dialog) current = null;
  };
  current = {dialog, close};
  get('close').onclick = close;
  dialog.addEventListener('cancel', event => { event.preventDefault(); close(); });
  dialog.addEventListener('close', close);
  dialog.showModal();

  async function start(deviceId) {
    const ticket = ++generation; stop(); captured = null;
    if (imageURL) { URL.revokeObjectURL(imageURL); imageURL = null; }
    photo.hidden = true; video.hidden = false;
    get('capture').hidden = false; get('capture').disabled = true;
    get('retake').hidden = true; get('use').hidden = true; device.disabled = true;
    status.textContent = 'Requesting camera permission…';
    try {
      if (!navigator.mediaDevices?.getUserMedia) throw new Error('Camera access is unavailable in this browser. Use Phone camera or upload a photo.');
      const next = await navigator.mediaDevices.getUserMedia({audio:false,video:{...(deviceId?{deviceId:{exact:deviceId}}:{facingMode:{ideal:'environment'}}),width:{ideal:2560},height:{ideal:1920}}});
      if (closed || ticket !== generation) { next.getTracks().forEach(t=>t.stop()); return; }
      stream = next; video.srcObject = stream; await video.play();
      if (closed || ticket !== generation) return;
      const cameras = (await navigator.mediaDevices.enumerateDevices()).filter(d=>d.kind==='videoinput');
      if (closed || ticket !== generation) return;
      device.replaceChildren(); cameras.forEach((cam,i)=>{const option=document.createElement('option');option.value=cam.deviceId;option.textContent=cam.label||`Camera ${i+1}`;device.append(option);});
      device.value = stream.getVideoTracks()[0].getSettings().deviceId || deviceId || device.value;
      device.disabled = cameras.length < 2; get('capture').disabled = false;
      status.textContent = 'Camera on · Ready to capture. Nothing is uploaded.';
    } catch (error) {
      if (closed || ticket !== generation) return;
      stop();
      status.textContent = ({NotAllowedError:'Camera permission was denied or blocked. Allow camera access in your browser settings, or use Phone camera / upload.',NotFoundError:'No camera was found. Connect a webcam or use Phone camera / upload.',NotReadableError:'Camera is busy or unavailable. Close other camera apps and try again.'})[error.name] || error.message;
      get('retake').hidden = false;
    }
  }
  device.onchange = () => start(device.value);
  get('retake').onclick = () => start(device.value || undefined);
  get('capture').onclick = async () => {
    if (!video.videoWidth || !video.videoHeight) { status.textContent = 'Camera image is not ready. Please try again.'; return; }
    const ticket = generation, canvas = document.createElement('canvas');
    const scale = Math.min(1,4096/Math.max(video.videoWidth,video.videoHeight));
    canvas.width = Math.round(video.videoWidth*scale); canvas.height = Math.round(video.videoHeight*scale);
    canvas.getContext('2d').drawImage(video,0,0,canvas.width,canvas.height);
    get('capture').disabled = true; stop();
    captured = await new Promise(resolve=>canvas.toBlob(resolve,'image/jpeg',.95));
    if (closed || ticket !== generation) return;
    if (!captured) { status.textContent='Could not capture a photo. Please retake.'; get('retake').hidden=false; return; }
    imageURL=URL.createObjectURL(captured); photo.src=imageURL;photo.hidden=false;video.hidden=true;
    get('capture').hidden=true;get('retake').hidden=false;get('use').hidden=false;device.disabled=true;
    status.textContent='Camera off · Check that all labels and numbers are readable before using this photo.';
  };
  get('use').onclick = () => { if(!captured)return;const file=new File([captured],'camera-document.jpg',{type:'image/jpeg'});close();onPhoto(file); };
  start();
}

window.addEventListener('pagehide', closeCamera);
document.addEventListener('visibilitychange',()=>{if(document.hidden)closeCamera();});
