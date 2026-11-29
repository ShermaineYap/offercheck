import json, re, pandas as pd, numpy as np

def load_jsonl(*paths):
    rows=[]
    for p in paths:
        with open(p) as f: rows += [json.loads(l) for l in f if l.strip()]
    return pd.DataFrame(rows)

def load_test():
    s=load_jsonl('data/test_scam_real.jsonl')
    g=load_jsonl('data/test_genuine_lowyat.jsonl','data/test_genuine_maukerja.jsonl')
    g['lang']=g.get('lang').fillna('en') if 'lang' in g else 'en'
    g['stage']='n/a'; g['group']=g['source']
    return pd.concat([s,g],ignore_index=True)

def load_emscad():
    d=pd.read_csv('data/emscad.csv')
    cols=['title','company_profile','description','requirements','benefits']
    d['text']=d[cols].fillna('').agg(' '.join,axis=1).str.replace(r'\s+',' ',regex=True)
    d['label']=d['fraudulent']
    return d[['text','label']]

def normalise(t):
    t=t.lower()
    t=re.sub(r'https?://\S+|wa\.me/\S+|www\.\S+',' url ',t)
    t=re.sub(r'\[(phone|email|link|name|account|company|surname|channel)\]',r' \1tok ',t)
    t=re.sub(r'\d',r'0',t)  # digits -> 0 so RM300 / RM800 share features
    return t
