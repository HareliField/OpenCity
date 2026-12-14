"""Conform the load-bearing pads in the local frame of each foam grip."""
import numpy as np

from movement import *
from laundry import HEIGHT_GRIP,Z_GRIP


def grip_frame(rig,m,points):
    b=m[rig.id['Basket']]
    axis=apply_transform(np.array([0,HEIGHT_GRIP,Z_GRIP]),b)
    return (points-axis)@b[:3,:3]


def radial(points,faces):
    """Nearest projected distance to the grip axis of a triangle on one side."""
    start=points[faces,1:]
    edge=np.roll(start,-1,axis=1)-start
    u=np.clip(-np.sum(edge*start,2)/np.maximum(1.e-20,np.sum(edge*edge,2)),0,1)
    dist=np.linalg.norm(start+edge*u[:,:,None],axis=2).min(1)
    cross=start[:,:,0]*edge[:,:,1]-start[:,:,1]*edge[:,:,0]
    dist[(cross.min(1)>0)|(cross.max(1)<0)]=0
    return dist


def pads(rig,v,f,weights):
    """Lower the pads onto the covered bar at full load.

    Solve for a smooth radial shift, then account for the chord error of the
    actual triangulation. Transform it back to bind space through blended
    skin matrices. This is a corrective shape, not a measured pressure law.
    """
    m=rig.sample(1.47)
    ids=np.flatnonzero(v[:,1]<1.24)
    take=np.full(len(v),-1,'i')
    take[ids]=np.arange(len(ids))
    faces=take[f]
    faces=faces[(faces>=0).all(1)]
    j,w=(x[ids] for x in weights)
    p=grip_frame(rig,m,skin(v[ids],(j,w),m))
    d=np.linalg.norm(p[:,1:],axis=1)
    radial_direction=p/np.maximum(1.e-8,d[:,None])
    radial_direction[:,0]=0
    seat=RADIUS+.000055
    target=seat+.205*(d-.0164)
    disp=(target-d)*ramp(.025,.018,d)
    # Protect the face interiors against the convex cylinder, including
    # boundaries where two UV vertices have the same geometric location.
    _,back=np.unique(v[ids],axis=0,return_inverse=True)
    back=back.ravel()
    for i in range(5):
        q=p+radial_direction*disp[:,None]
        gap=radial(q,faces)-seat
        correction=np.zeros(len(ids))
        np.maximum.at(correction,back[faces],-gap[:,None])
        disp+=correction[back]
    desired=disp[:,None]*radial_direction@m[rig.id['Basket'],:3,:3].T
    linear=(m[j,:3,:3]*w[:,:,None,None]).sum(1)
    delta=np.zeros_like(v)
    delta[ids]=np.linalg.solve(linear,desired[:,:,None])[:,:,0]
    return delta
