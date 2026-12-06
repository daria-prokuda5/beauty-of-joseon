/** Extend only the frame's blank paper borders. The artwork is drawn unchanged. */
export function drawRoutinePaper(context:CanvasRenderingContext2D,source:CanvasImageSource,sourceWidth:number,sourceHeight:number,width:number,height:number,artHeight:number,paperColor:string){
  // Reset fractional edge coverage so a reverse scrub cannot retain old ink.
  context.fillStyle=paperColor;context.fillRect(0,0,width,height);
  const imageWidth=artHeight*sourceWidth/sourceHeight;
  const left=(width-imageWidth)/2;
  const right=left+imageWidth;
  // This empty strip between scenes contains paper only, in every frame.
  // Use real grain rather than stretching one pixel into vertical streaks.
  if(artHeight<height)context.drawImage(source,0,sourceHeight*950/1580,sourceWidth,sourceHeight*100/1580,0,artHeight-1,width,height-artHeight+1);
  if(left>0){
    context.save();context.translate(left+1,0);context.scale(-1,1);
    context.drawImage(source,0,0,8,sourceHeight,0,0,left+1,artHeight);
    context.restore();
  }
  if(right<width){
    context.save();context.translate(width,0);context.scale(-1,1);
    context.drawImage(source,sourceWidth-8,0,8,sourceHeight,0,0,width-right+1,artHeight);
    context.restore();
  }
  context.drawImage(source,left,0,imageWidth,artHeight);
}
