"""Compare the default mask with exposed and raw clothing on selected high-flexion poses."""
from audit import *
from PIL import Image
views=[('idle',0,0),('walk',6,120),('run',3,-70),('run',10,15),('agree',15,110),('headshake',22,-27),('sad_pose',35,22),('sneak_pose',32,-33)]
variants=[('shirt',29,False),('open-jacket',30,False),('unmasked',31,True)]
checks=Contacts()
report={}
for key,mask,raw in variants:
    r=Review(mask,raw)
    report[key]={}
    chosen=[(a,b) for a,b in pairs if a in r.parts and b in r.parts]
    image=Image.new('RGB',(1440,1160))
    for index,(name,i,angle) in enumerate(views):
        p=r.pose(name,i)
        data=batch(checks,r,p,p,chosen)
        report[key][name+'-'+str(i)]={k:dict(endpointPairs=n,longestSegmentMM=m) for k,(n,_,m) in data.items()}
        print(key,name,i,[(k,d[0],d[2]) for k,d in data.items() if d[0]],flush=True)
        image.paste(r.render(p,angle,360,580,span=2.23,aa=1),(index%4*360,index//4*580))
    image.save(HERE/(key+'-check.jpg'),quality=93)
(HERE/'layers-check.json').write_text(json.dumps(report,indent=2)+'\n')
