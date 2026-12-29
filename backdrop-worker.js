/* Render randomized sectors outside the animation thread. */
"use strict";
importScripts("graphics.js?v=0.30.0");
self.onmessage=({data})=>{const {key,w,h,wave,seed,selection}=data;try{const pixels=GalaxyGraphics.makeSpace(w,h,wave,seed,selection);self.postMessage({key,w,h,pixels},[pixels.buffer])}catch(error){self.postMessage({key,error:String(error)})}};
