import sys,json,pickle; sys.path.insert(0,'ml')
from common import *
import numpy as np
vecs,clf=pickle.load(open('results/adapted.pkl','rb'))
coef=clf.coef_[0]; off=0; out={'intercept':float(clf.intercept_[0]),'parts':[]}
for name,v in vecs:
    voc=v.vocabulary_; n=len(voc); c=coef[off:off+n]; idf=v.idf_
    terms=sorted(voc,key=voc.get)
    out['parts'].append({'name':name,'analyzer':v.analyzer,'ngram':list(v.ngram_range),
        'terms':terms,'idf':[round(float(x),4) for x in idf],'coef':[round(float(x),4) for x in c]})
    off+=n
json.dump(out,open('results/model.json','w'),separators=(',',':'),ensure_ascii=False)

