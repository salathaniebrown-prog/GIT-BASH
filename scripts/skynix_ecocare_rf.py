import os,time,json,sqlite3,random
try:
 import numpy as np
 from sklearn.ensemble import RandomForestClassifier
 HAS_SK=True
except Exception:
 HAS_SK=False

DB=str(os.path.expanduser("~/projects/GIT-BASH/astra_datalab.db"))
def _init_db():
 c=sqlite3.connect(DB,timeout=30); c.execute("PRAGMA journal_mode=WAL;")
 c.execute("CREATE TABLE IF NOT EXISTS v1080_noc_ecocare(ts REAL,pdu_kw REAL,cooling_delta_c REAL,vib_mm_s REAL,k8s_load REAL,risk_prob REAL,alert TEXT)"); c.commit(); c.close()

def _train_rf():
 if not HAS_SK: return None
 rng=np.random.RandomState(42)
 X=rng.uniform([40,2.0,0.5,0.1],[140,18.0,9.5,1.0],(400,4))
 y=((X[:,0]>115)|(X[:,1]>13.5)|(X[:,2]>6.8)).astype(int)
 clf=RandomForestClassifier(n_estimators=40,max_depth=5,random_state=42).fit(X,y)
 return clf

_CLF=_train_rf()

def evaluate_noc_ecocare(ram_pct=81.3):
 _init_db()
 pdu=round(random.uniform(62.0,124.0),2)
 cool=round(random.uniform(4.2,15.2),2)
 vib=round(random.uniform(1.1,7.4),2)
 k8s=round(ram_pct/100.0,3)
 if _CLF is not None:
  prob=float(_CLF.predict_proba([[pdu,cool,vib,k8s]])[0][1])
 else:
  prob=round(min(0.99,max(0.02,(pdu/140)*0.4+(cool/18)*0.35+(vib/9.5)*0.25)),3)
 alert="CRITICAL_DEGRADATION" if prob>=0.7 else ("WARN_DRIFT" if prob>=0.4 else "NOMINAL")
 c=sqlite3.connect(DB,timeout=30); c.execute("INSERT INTO v1080_noc_ecocare VALUES(?,?,?,?,?,?,?)",(time.time(),pdu,cool,vib,k8s,round(prob,3),alert)); c.commit(); c.close()
 return {"v":"v1080","skynix_noc":{"k8s_load":k8s,"status":alert},"ecocare_cbm":{"pdu_kw":pdu,"cooling_delta_c":cool,"vib_mm_s":vib,"rf_degradation_prob":round(prob,3),"engine":"RandomForest" if HAS_SK else "FallbackHeuristic"}}
