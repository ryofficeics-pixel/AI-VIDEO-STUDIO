import json,sys,os
cfg=json.load(open('config/voice.json'))['emotions']; L=json.load(open('bench/lines.json'))
for name,ref in (('cb_ref','voices/narrator_ref.wav'),('cb_default',None)):
    segs=[{'key':f'{name}_{i}','text':t,'exaggeration':cfg[e]['exaggeration'],'cfg':cfg[e]['cfg'],'temperature':cfg[e]['temperature']} for i,e,t in L]
    json.dump({'reference':ref,'seed':1234,'segments':segs},open(f'bench/{name}.job.json','w'))
