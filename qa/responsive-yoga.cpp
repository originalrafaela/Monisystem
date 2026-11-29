// Geometry regression against the Yoga sources shipped with this React Native.
// Text measurement is synthetic: this does NOT replace Android font shaping or screenshots.
#include <yoga/Yoga.h>
#include <algorithm>
#include <cmath>
#include <cstdlib>
#include <iostream>
#include <vector>
struct TextMeasure { float naturalWidth; float lineHeight; };
std::vector<TextMeasure*> measures;
YGSize measure(YGNodeConstRef node, float width, YGMeasureMode mode, float, YGMeasureMode) {
  auto* text = static_cast<TextMeasure*>(YGNodeGetContext(node));
  float available = mode == YGMeasureModeUndefined ? text->naturalWidth : std::max(1.0f, width);
  return {std::min(available, text->naturalWidth), std::ceil(text->naturalWidth / available) * text->lineHeight};
}
YGNodeRef add(YGNodeRef parent) {
  auto node = YGNodeNew(); YGNodeInsertChild(parent,node,YGNodeGetChildCount(parent)); return node;
}
YGNodeRef text(YGNodeRef parent, float naturalWidth, float lineHeight) {
  auto node=add(parent); auto* m=new TextMeasure{naturalWidth,lineHeight}; measures.push_back(m);
  YGNodeSetContext(node,m); YGNodeSetMeasureFunc(node,measure); YGNodeStyleSetFlexShrink(node,1);
  YGNodeStyleSetMinWidth(node,0); YGNodeStyleSetMaxWidthPercent(node,100); return node;
}
std::vector<YGNodeRef> buttons;
YGNodeRef button(YGNodeRef parent, int chars, float fontScale, float px, float py, float font) {
  auto node=add(parent); YGNodeStyleSetFlexDirection(node,YGFlexDirectionRow);
  YGNodeStyleSetMinWidth(node,48); YGNodeStyleSetMinHeight(node,48);
  YGNodeStyleSetMaxWidthPercent(node,100); YGNodeStyleSetFlexShrink(node,1);
  YGNodeStyleSetPadding(node,YGEdgeHorizontal,px); YGNodeStyleSetPadding(node,YGEdgeVertical,py);
  text(node,chars*font*fontScale*0.62f,font*fontScale*1.25f); buttons.push_back(node); return node;
}
bool inside(YGNodeRef parent) {
  for(size_t i=0;i<YGNodeGetChildCount(parent);i++) {
    auto child=YGNodeGetChild(parent,i); float left=YGNodeLayoutGetLeft(child), width=YGNodeLayoutGetWidth(child);
    if(left < -0.6f || left+width > YGNodeLayoutGetWidth(parent)+0.6f) return false;
    if(!inside(child)) return false;
  }
  return true;
}
int main(int argc,char** argv) {
  if(argc!=13)return 2;
  float w=std::atof(argv[1]), h=std::atof(argv[2]), scale=std::atof(argv[3]);
  float hp=std::atof(argv[4]), vp=std::atof(argv[5]), gap=std::atof(argv[6]), maxWidth=std::atof(argv[7]);
  float cardPadding=std::atof(argv[8]), px=std::atof(argv[9]), py=std::atof(argv[10]), font=std::atof(argv[11]), inset=std::atof(argv[12]);
  // ScrollView content has no fixed height. Android viewport is reduced by the IME.
  auto scroll=YGNodeNew(); YGNodeStyleSetWidth(scroll,w); YGNodeStyleSetPadding(scroll,YGEdgeHorizontal,hp);
  YGNodeStyleSetPadding(scroll,YGEdgeVertical,vp);
  auto content=add(scroll); YGNodeStyleSetWidthPercent(content,100); YGNodeStyleSetMaxWidth(content,maxWidth);
  YGNodeStyleSetAlignSelf(content,YGAlignCenter); YGNodeStyleSetGap(content,YGGutterAll,gap);
  text(content,55*28*scale*0.62f,34*scale); // Long heading, grows vertically.
  auto card=add(content); YGNodeStyleSetPadding(card,YGEdgeAll,cardPadding);
  YGNodeStyleSetGap(card,YGGutterAll,12);
  auto row=add(card); YGNodeStyleSetFlexDirection(row,YGFlexDirectionRow); YGNodeStyleSetFlexWrap(row,YGWrapWrap); YGNodeStyleSetGap(row,YGGutterAll,8);
  for(int chars:{5,22,45,90})button(row,chars,scale,px,py,font);
  text(card,100*16*scale*0.62f,24*scale); // Long email/description.
  auto nested=add(card); YGNodeStyleSetPadding(nested,YGEdgeAll,inset);
  YGNodeStyleSetGap(nested,YGGutterAll,12);
  text(nested,70*20*scale*0.62f,28*scale);
  auto photo=add(nested); YGNodeStyleSetWidthPercent(photo,100); YGNodeStyleSetAspectRatio(photo,1.6f); YGNodeStyleSetMaxHeight(photo,320);
  for(int i=0;i<4;i++) { auto input=add(nested); YGNodeStyleSetWidthPercent(input,100); YGNodeStyleSetMinHeight(input,48); }
  button(nested,65,scale,px,py,font);
  YGNodeCalculateLayout(scroll,w,YGUndefined,YGDirectionLTR);
  bool fits=inside(scroll),touches=true;
  for(auto b:buttons)touches &= YGNodeLayoutGetWidth(b)>=47.5f && YGNodeLayoutGetHeight(b)>=47.5f;
  std::cout << "{\"widthDp\":"<<w<<",\"heightDp\":"<<h<<",\"fontScale\":"<<scale
    <<",\"horizontalOverflow\":"<<(fits?"false":"true")<<",\"touchTargets48Dp\":"<<(touches?"true":"false")
    <<",\"contentHeightDp\":"<<YGNodeLayoutGetHeight(scroll)<<",\"verticalScrollRequired\":"<<(YGNodeLayoutGetHeight(scroll)>h?"true":"false")<<"}\n";
  YGNodeFreeRecursive(scroll); for(auto m:measures)delete m;
  return fits&&touches?0:1;
}
