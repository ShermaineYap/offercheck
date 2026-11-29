import sys, json, importlib.util; sys.path.insert(0,'ml')
from common import *
import numpy as np, scipy.sparse as sp
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import LogisticRegression
from sklearn.model_selection import train_test_split
from sklearn.metrics import precision_recall_fscore_support, roc_auc_score, confusion_matrix
from sklearn.metrics.pairwise import cosine_similarity

spec=importlib.util.spec_from_file_location('syn','data/train_my_synthetic.py'); syn=importlib.util.module_from_spec(spec); spec.loader.exec_module(syn)
my=pd.DataFrame({'text':syn.SCAM+syn.GENUINE,'label':[1]*len(syn.SCAM)+[0]*len(syn.GENUINE)})
em=load_emscad(); te=load_test()
tr,ho=train_test_split(em,test_size=0.2,stratify=em.label,random_state=0)

def fit(train_df, weights=None, char=True):
    wv=TfidfVectorizer(ngram_range=(1,2),min_df=2,max_features=20000,sublinear_tf=True)
    mats=[wv.fit_transform(train_df.text.map(normalise))]; vecs=[('word',wv)]
    if char:
        cv=TfidfVectorizer(analyzer='char_wb',ngram_range=(3,5),min_df=3,max_features=30000,sublinear_tf=True)
        mats.append(cv.fit_transform(train_df.text.map(normalise))); vecs.append(('char',cv))
    X=sp.hstack(mats).tocsr()
    clf=LogisticRegression(max_iter=4000,class_weight='balanced',C=4).fit(X,train_df.label,sample_weight=weights)
    return vecs,clf
def proba(model,texts):
    vecs,clf=model; n=[normalise(t) for t in texts]
    return clf.predict_proba(sp.hstack([v.transform(n) for _,v in vecs]).tocsr())[:,1]
def metrics(y,p,t=.5):
    pr,rc,f1,_=precision_recall_fscore_support(y,p>=t,average='binary',zero_division=0)
    tn,fp,fn,tp=confusion_matrix(y,p>=t,labels=[0,1]).ravel()
    return dict(n=len(y),precision=round(pr,3),recall=round(rc,3),f1=round(f1,3),auc=round(roc_auc_score(y,p),3),tp=int(tp),fp=int(fp),fn=int(fn),tn=int(tn))
def boot_ci(y,p,stat,B=2000,seed=0):
    rng=np.random.default_rng(seed); y=np.asarray(y); p=np.asarray(p); vals=[]
    for _ in range(B):
        i=rng.integers(0,len(y),len(y))
        if y[i].min()==y[i].max(): continue
        vals.append(stat(y[i],p[i]))
    return [round(float(np.percentile(vals,2.5)),3), round(float(np.percentile(vals,97.5)),3)]
rec=lambda y,p: ((p>=.5)&(y==1)).sum()/max(1,(y==1).sum())
fpr=lambda y,p: ((p>=.5)&(y==0)).sum()/max(1,(y==0).sum())

R={}
base=fit(tr,char=False)
pb=proba(base,te.text); R['baseline_emscad_word']=dict(emscad_holdout=metrics(ho.label,proba(base,ho.text)),malaysia_real=metrics(te.label,pb),recall_ci=boot_ci(te.label,pb,rec),fpr_ci=boot_ci(te.label,pb,fpr))
ab=fit(tr)
pab=proba(ab,te.text); R['ablation_emscad_word_char']=dict(emscad_holdout=metrics(ho.label,proba(ab,ho.text)),malaysia_real=metrics(te.label,pab),recall_ci=boot_ci(te.label,pab,rec),fpr_ci=boot_ci(te.label,pab,fpr))
trA=pd.concat([tr,my],ignore_index=True); w=np.r_[np.ones(len(tr)),np.full(len(my),8.0)]
adap=fit(trA,weights=w)
pa=proba(adap,te.text); R['adapted_emscad_plus_my']=dict(emscad_holdout=metrics(ho.label,proba(adap,ho.text)),malaysia_real=metrics(te.label,pa),recall_ci=boot_ci(te.label,pa,rec),fpr_ci=boot_ci(te.label,pa,fpr))
te['p_base']=pb; te['p_adapted']=pa
for k in ['lang','stage']:
    R['adapted_by_'+k]={str(g):metrics(d.label,d.p_adapted) if d.label.nunique()>1 else {'n':len(d),'flagged_rate':round(float((d.p_adapted>=.5).mean()),3)} for g,d in te.groupby(k)}
# leakage: nearest synthetic neighbour for each test item (char 3-5 tfidf cosine)
lv=TfidfVectorizer(analyzer='char_wb',ngram_range=(3,5)).fit(pd.concat([my.text,te.text]).map(normalise))
S=cosine_similarity(lv.transform(te.text.map(normalise)),lv.transform(my.text.map(normalise)))
te['nn_sim']=S.max(1)
R['leakage']=dict(max=round(float(S.max()),3),median=round(float(np.median(S.max(1))),3),p95=round(float(np.percentile(S.max(1),95)),3))
json.dump(R,open('results/metrics.json','w'),indent=2)
te.to_csv('results/test_predictions.csv',index=False)
print(json.dumps({k:R[k] for k in ['baseline_emscad_word','ablation_emscad_word_char','adapted_emscad_plus_my','leakage']},indent=1))
print(json.dumps({k:v for k,v in R.items() if k.startswith('adapted_by')},indent=1))
print(te.sort_values('nn_sim',ascending=False)[['nn_sim','label','text']].head(5).to_string())
import pickle; pickle.dump(adap,open('results/adapted.pkl','wb'))
