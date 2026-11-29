import scipy.sparse as sp
from common import normalise
def proba(model,texts):
    vecs,clf=model; n=[normalise(t) for t in texts]
    return clf.predict_proba(sp.hstack([v.transform(n) for _,v in vecs]).tocsr())[:,1]
