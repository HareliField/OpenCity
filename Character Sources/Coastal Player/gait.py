"""Measure support, flight and material point slip under forward root travel."""
from review import *
def gait(verbose=False):
    r=Review()
    m=r.parts['Sole']; report={}
    for name in ['walk','run']:
        take=r.motions[name];rate=take['fps']
        prev=None; frames=[]
        for i,frame in enumerate(take['frames']):
            b=np.array(frame).reshape(-1,4,4).transpose(0,2,1)
            a=sum(b[m['j'][:,j],:3]*m['w'][:,j,None,None] for j in range(4))
            p=np.einsum('ijk,ik->ij',a[:,:,:3],m['v'])+a[:,:,3]
            p[:,2]+=i*take['speed']/rate
            feet=np.split(p,2)
            heights=np.array([f[:,1].min() for f in feet])
            mm=np.round(heights*1000,2)
            slip=None
            if prev is not None and min(mm)<2:
                k=np.argmin(prev[:,1]+p[:,1])
                if prev[k,1]<.006 and p[k,1]<.006:slip=float(np.linalg.norm((p[k]-prev[k])[[0,2]])*1000)
            row=dict(time=i/rate,soleMM=mm.tolist(),support=[side for side,h in zip(['L','R'],mm) if h<=2],slipMM=round(slip,2) if slip is not None else None)
            frames.append(row)
            if verbose:print(name,i,row['support'],row['soleMM'],row['slipMM'],np.round(b[0,:3,3],3).tolist())
            prev=p
        values=[r['slipMM'] for r in frames if r['slipMM'] is not None]
        report[name]=dict(speedMPS=take['speed'],frames=frames,flightSamples=sum(not r['support'] for r in frames),maxGapMM=max(min(r['soleMM']) for r in frames),slipSamples=len(values),medianSlipMM=float(np.median(values)),maxSlipMM=max(values))
    return report
if __name__=='__main__':
    report=gait(True)
    (HERE/'gait-check.json').write_text(json.dumps(report,indent=2)+'\n')
