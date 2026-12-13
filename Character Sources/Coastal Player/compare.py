from review import *
r=Review()
image=Image.new('RGB',(1920,1360))
for j,(name,frame,a) in enumerate([('idle',0,0),('walk',9,155),('run',14,-74),('run',3,18),('sneak_pose',19,42),('sad_pose',22,26),('headshake',10,0),('agree',26,35)]):
    p=r.pose(name,frame)
    image.paste(r.render(p,a,480,680,span=2.17,aa=1,center=(0,.933,0)),(480*(j%4),680*(j//4)))
image.save('comparison.jpg',quality=93)
faces=Image.new('RGB',(1400,640))
for j,i in enumerate([0,14,16,19,25,34,46,54]):
    p=r.pose('idle',i)
    faces.paste(r.render(p,0,350,320,span=.25,center=(0,1.674,0),aa=1),(350*(j%4),320*(j//4)))
faces.save('face-review.jpg',quality=95)
