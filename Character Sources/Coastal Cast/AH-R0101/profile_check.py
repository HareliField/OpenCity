"""Compare the raw scan in the shoe frame with the fitted and moving profiles."""
import json
from PIL import Image
from viewing import Session
from bench import *


def y_slice(p,h,tol=.003):
    return p[abs(p[:,1]-h)<tol]


def measure(p):
    # Sample the mid-sagittal contour below the lower lip and a side section
    # through the knot. Retain physical units in the report.
    chin=y_slice(p,1.428,.005)
    bun=y_slice(p,1.447,.009)
    return dict(chinZmm=round(1000*float(chin[abs(chin[:,0])<.019,2].max()),2),
                bunZmm=round(1000*float(bun[bun[:,0]<-.021,2].min()),2))


def main():
    viewer=Session()
    g,v,n,uv,f=source()
    viewer.add(g,'Raw',0,dict(POSITION=v,TEXCOORD_0=uv,tri=f))
    body=viewer.mesh['Suki']
    origin=body['POSITION']
    report=dict(raw=measure(v),rest=measure(origin))
    assert abs(report['raw']['chinZmm']-report['rest']['chinZmm'])<2
    assert abs(report['raw']['bunZmm']-report['rest']['bunZmm'])<2
    (ROOT/'profile-check.json').write_text(json.dumps(report,indent=2)+'\n')
    print(report)
    pieces=[{'Raw':(v,n)},{'Suki':(origin,body['NORMAL'])},viewer.pose(37),viewer.pose(84)]
    sheet=Image.new('RGB',(1840,496))
    for k,pose in enumerate(pieces):
        img=viewer.render(pose,90+(np.degrees(AISLE_YAW) if k>=2 else 0),460,496,(0,1.498,-.002),.415,aa=2)
        sheet.paste(img,(460*k,0))
    sheet.save(ROOT/'profile.jpg',quality=97)


if __name__=='__main__':main()
