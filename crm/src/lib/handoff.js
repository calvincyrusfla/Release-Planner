// Hands a camera photo from the tab bar's Scan button to the quick-capture screen.
let pending = null;
export function handOffPhoto(file) { pending = file; }
export function takePhoto() { const f = pending; pending = null; return f; }
