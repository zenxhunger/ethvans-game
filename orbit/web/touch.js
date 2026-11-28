// Pointer IDs keep movement and action independent when two thumbs are down.
export class TouchStick {
  constructor(){this.pointer=null;this.input={};}
  start(id){if(this.pointer!==null)return false;this.pointer=id;return true;}
  move(id,x,y,radius){
    if(id!==this.pointer)return null;
    const distance=Math.hypot(x,y),scale=distance>radius?radius/distance:1;
    const dx=x*scale,dy=y*scale,dead=radius*.2;
    this.input={ArrowLeft:dx < -dead,ArrowRight:dx > dead,ArrowUp:dy < -dead,ArrowDown:dy > dead};
    return {x:dx,y:dy,input:this.input};
  }
  end(id){if(id!==this.pointer)return false;this.pointer=null;this.input={};return true;}
  reset(){this.pointer=null;this.input={};}
}
