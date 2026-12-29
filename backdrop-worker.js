/* Render randomized sectors outside the animation thread. */
"use strict";
importScripts("graphics.js?v=0.21.0");
self.onmessage=({data})=>{const {key,w,h,wave,seed}=data;try{const pixels=GalaxyGraphics.makeSpace(w,h,wave,seed);self.postMessage({key,w,h,pixels},[pixels.buffer])}catch(error){self.postMessage({key,error:String(error)})}};
