"""Italian conjugation by rule plus irregular tables. conj(base) gives simple tenses; table(v) builds all 10 tenses for an entry."""
import re
ISC = set('''capire finire preferire pulire spedire costruire guarire restituire sostituire tossire starnutire unire fallire tradire punire
diminuire suggerire gestire condire digerire inserire trasferire approfondire stupire arrossire dimagrire ferire favorire garantire fornire
colpire esaurire agire reagire distribuire contribuire obbedire impedire chiarire proibire riferire subire abolire definire stabilire attribuire
ammorbidire appassire arricchire istruire licenziare influire rapire smentire sparire scolpire seppellire esibire percepire concepire costituire
schiarire infastidire smarrire arrostire impazzire punire guarnire svanire fiorire pattuire indebolire ingrandire inghiottire partorire bandire demolire fiorire intuire usufruire zittire tradurre farcire'''.split()) - {'licenziare','tradurre'}
STRESSED_I = set('sciare inviare rinviare avviare spiare deviare sviare obliare espiare ravviare'.split())
# strong passato remoto: ending of the infinitive -> 1st person singular ending
REM = {'chiudere':'chiusi','cludere':'clusi','ludere':'lusi','piovere':'piovvi','ridere':'risi','cidere':'cisi','videre':'visi','prendere':'presi','scendere':'scesi','spendere':'spesi',
'tendere':'tesi','fendere':'fesi','rendere':'resi','cendere':'cesi','pendere':'pesi','scondere':'scosi','spondere':'sposi','fondere':'fusi','chiedere':'chiesi',
'mettere':'misi','primere':'pressi','leggere':'lessi','correggere':'corressi','proteggere':'protessi','reggere':'ressi','scrivere':'scrissi','vivere':'vissi',
'scutere':'scussi','muovere':'mossi','succedere':'successi','cadere':'caddi','conoscere':'conobbi','crescere':'crebbi','nascere':'nacqui','rompere':'ruppi',
'perdere':'persi','correre':'corsi','vincere':'vinsi','piangere':'piansi','giungere':'giunsi','spingere':'spinsi','dipingere':'dipinsi','stringere':'strinsi',
'fingere':'finsi','tingere':'tinsi','volgere':'volsi','struggere':'strussi','friggere':'frissi','figgere':'fissi','dirigere':'diressi','assumere':'assunsi',
'mergere':'mersi','accorgere':'accorsi','sorgere':'sorsi','porgere':'porsi','mordere':'morsi','suadere':'suasi','vadere':'vasi','plodere':'plosi',
'risolvere':'risolsi','solvere':'solsi','stinguere':'stinsi','cuocere':'cossi','cedere':'','concedere':'concessi','annettere':''}
ETTI = ('credere','vendere','cedere','godere','ricevere','sedere')
CONTR = {'cadere':'cadr','vivere':'vivr','godere':'godr'}
E = dict(imperf=['vo','vi','va','vamo','vate','vano'], fut=['ò','ai','à','emo','ete','anno'], cond=['ei','esti','ebbe','emmo','este','ebbero'])

def irr(pres=None, cong=None, fut=None, rem=None, weak=None, imp=None, imperf=None): return locals()
def P(s): return s.split()
IRR = {
'essere':irr(P('sono sei è siamo siete sono'),P('sia siamo siate siano'),'sar',P('fui fosti fu fummo foste furono'),imp='sii',imperf=P('ero eri era eravamo eravate erano')),
'avere':irr(P('ho hai ha abbiamo avete hanno'),P('abbia abbiamo abbiate abbiano'),'avr','ebbi',imp='abbi'),
'andare':irr(P('vado vai va andiamo andate vanno'),P('vada andiamo andiate vadano'),'andr',imp="va' / vai"),
'dare':irr(P('do dai dà diamo date danno'),P('dia diamo diate diano'),'dar',P('diedi desti diede demmo deste diedero'),imp="da' / dai"),
'stare':irr(P('sto stai sta stiamo state stanno'),P('stia stiamo stiate stiano'),'star',P('stetti stesti stette stemmo steste stettero'),imp="sta' / stai"),
'fare':irr(P('faccio fai fa facciamo fate fanno'),P('faccia facciamo facciate facciano'),'far','feci',weak='face',imp="fa' / fai",imperf='face'),
'dire':irr(P('dico dici dice diciamo dite dicono'),P('dica diciamo diciate dicano'),'dir','dissi',weak='dice',imp="di'",imperf='dice'),
'porre':irr(P('pongo poni pone poniamo ponete pongono'),P('ponga poniamo poniate pongano'),'porr','posi',weak='pone',imp='poni',imperf='pone'),
'durre':irr(P('duco duci duce duciamo ducete ducono'),P('duca duciamo duciate ducano'),'durr','dussi',weak='duce',imp='duci',imperf='duce'),
'trarre':irr(P('traggo trai trae traiamo traete traggono'),P('tragga traiamo traiate traggano'),'trarr','trassi',weak='trae',imp='trai',imperf='trae'),
'venire':irr(P('vengo vieni viene veniamo venite vengono'),P('venga veniamo veniate vengano'),'verr','venni',imp='vieni'),
'tenere':irr(P('tengo tieni tiene teniamo tenete tengono'),P('tenga teniamo teniate tengano'),'terr','tenni',imp='tieni'),
'rimanere':irr(P('rimango rimani rimane rimaniamo rimanete rimangono'),P('rimanga rimaniamo rimaniate rimangano'),'rimarr','rimasi',imp='rimani'),
'valere':irr(P('valgo vali vale valiamo valete valgono'),P('valga valiamo valiate valgano'),'varr','valsi',imp='vali'),
'salire':irr(P('salgo sali sale saliamo salite salgono'),P('salga saliamo saliate salgano'),imp='sali'),
'uscire':irr(P('esco esci esce usciamo uscite escono'),P('esca usciamo usciate escano'),imp='esci'),
'morire':irr(P('muoio muori muore moriamo morite muoiono'),P('muoia moriamo moriate muoiano'),imp='muori'),
'potere':irr(P('posso puoi può possiamo potete possono'),P('possa possiamo possiate possano'),'potr'),
'volere':irr(P('voglio vuoi vuole vogliamo volete vogliono'),P('voglia vogliamo vogliate vogliano'),'vorr','volli'),
'dovere':irr(P('devo devi deve dobbiamo dovete devono'),P('debba dobbiamo dobbiate debbano'),'dovr'),
'sapere':irr(P('so sai sa sappiamo sapete sanno'),P('sappia sappiamo sappiate sappiano'),'sapr','seppi',imp='sappi'),
'vedere':irr(fut='vedr',rem='vidi'),
'bere':irr(P('bevo bevi beve beviamo bevete bevono'),P('beva beviamo beviate bevano'),'berr','bevvi',weak='beve',imp='bevi',imperf='beve'),
'sedere':irr(P('siedo siedi siede sediamo sedete siedono'),P('sieda sediamo sediate siedano'),imp='siedi'),
'gliere':irr(P('lgo gli glie gliamo gliete lgono'),P('lga gliamo gliate lgano'),rem='lsi',imp='gli'),
'spegnere':irr(P('spengo spegni spegne spegniamo spegnete spengono'),P('spenga spegniamo spegniate spengano'),rem='spensi',imp='spegni'),
'acere':irr(P('accio aci ace acciamo acete acciono'),P('accia acciamo acciate acciano'),rem='acqui',imp='aci'),
'parire':irr(P('paio pari pare pariamo parite paiono'),P('paia pariamo pariate paiano'),rem='parvi',imp='pari'),
'cuocere':irr(P('cuocio cuoci cuoce cuociamo cuocete cuociono'),P('cuocia cuociamo cuociate cuociano'),rem='cossi',imp='cuoci'),
'empire':irr(P('empio empi empie empiamo empite empiono'),P('empia empiamo empiate empiano'),imp='empi'),
'compiere':irr(P('compio compi compie compiamo compiete compiono'),P('compia compiamo compiate compiano'),rem=P('compii compisti compì compimmo compiste compirono'),imp='compi'),
'cucire':irr(P('cucio cuci cuce cuciamo cucite cuciono'),P('cucia cuciamo cuciate cuciano'),imp='cuci'),
'udire':irr(P('odo odi ode udiamo udite odono'),P('oda udiamo udiate odano'),imp='odi')}
NOT_IRR = {'sparire','ripetere','competere','vendere','prevalere?','godere'}   # look irregular by ending, are not
FULLFUT = {'prevedere','provvedere','ravvedere','svenire'}                             # prevederò, not prevedrò

def suffix(base, d):
    c = [k for k in d if base == k or (len(k) > 3 and base.endswith(k))]
    return max(c, key=len) if c else None

def irregular(base):
    if base in NOT_IRR: return None, ''
    k = suffix(base, IRR)
    if k in ('potere','sedere') and base not in (k,'possedere'): k = None
    if k in ('essere','avere','udire','andare','dovere','volere','cucire','salire','sapere') and base not in (k,'risalire','assalire','scucire','ricucire','riavere'): k = None
    if k in ('dare','stare') and base not in (k,'ridare','ristare','sottostare'): k = None
    if k == 'fare' and not re.search(r'(^|ri|dis|soddis|sopraf|assue|lique|contraf|stupe)fare$', base): k = None
    if k == 'dire' and not re.search(r'(^|ri|dis|contrad|pre|bene|male|inter|ad)dire$|contraddire$', base): k = None
    if k == 'uscire' and base not in ('uscire','riuscire'): k = None
    if k == 'empire' and base not in ('riempire','empire'): k = None
    if k == 'bere' and base != 'bere': k = None
    if k == 'morire' and base != 'morire': k = None
    if k is None and base in ('dire','fare','dare','bere'): k = base
    return k, (base[:-len(k)] if k else '')

def strong(r1, weak):          # r1 = "presi", weak = "prende" -> six forms
    s = r1[:-1]; return [s+'i', weak+'sti', s+'e', weak+'mmo', weak+'ste', s+'ero']

def conj(base, isc=None):
    c = base[-3:]; st = base[:-3]; th = {'are':'a','ere':'e','ire':'i'}.get(c, 'e'); k, pre = irregular(base); I = IRR.get(k) if k else None
    isc = (base in ISC) if isc is None else isc
    out = {}
    hard = c == 'are' and st[-1:] in 'cg'; soft = c == 'are' and re.search('(c|g|sc)i$', st) and base not in STRESSED_I
    i_end = c == 'are' and st.endswith('i') and base not in STRESSED_I
    h = st + ('h' if hard else ''); ii = st[:-1] if i_end or (c == 'are' and base in STRESSED_I) else h     # stem before endings in i
    if c == 'are':
        tu = st + 'i' if base in STRESSED_I else ii + 'i'
        out['pres'] = [st+'o', tu, st+'a', ii+'iamo', st+'ate', st+'ano']
        s = st + 'i' if base in STRESSED_I else ii + 'i'; out['cong'] = [s, ii+'iamo', ii+'iate', s+'no']
        imp = st + 'a'
    else:
        x = st + 'isc' if isc and c == 'ire' else st
        out['pres'] = [x+'o', x+'i', x+'e', st+'iamo', st+th+'te', x+'ono']
        out['cong'] = [x+'a', st+'iamo', st+'iate', x+'ano']; imp = x + 'i'
    fst = {'are': (st[:-1] if soft else h) + 'er', 'ere': st + 'er', 'ire': st + 'ir'}.get(c, st)
    ck = suffix(base, CONTR)
    if ck: fst = base[:-len(ck)] + CONTR[ck]
    impf = st + th
    if c == 'are': rem = [st+'ai', st+'asti', st+'ò', st+'ammo', st+'aste', st+'arono']
    elif c == 'ire': rem = [st+'ii', st+'isti', st+'ì', st+'immo', st+'iste', st+'irono']
    else:
        rk = suffix(base, REM)
        if rk and REM[rk]: rem = strong(base[:-len(rk)] + REM[rk], st + 'e')
        elif base.endswith(ETTI) or base in ('dovere','sedere'): rem = [st+'etti', st+'esti', st+'ette', st+'emmo', st+'este', st+'ettero']
        else: rem = [st+'ei', st+'esti', st+'é', st+'emmo', st+'este', st+'erono']
    if I:
        if I['pres']: out['pres'] = [pre + p for p in I['pres']]
        if I['cong']: out['cong'] = [pre + p for p in I['cong']]
        if I['fut'] and base not in FULLFUT: fst = pre + I['fut']
        if I['imp']: imp = ' / '.join(pre + p for p in I['imp'].split(' / '))
        if isinstance(I['rem'], list): rem = [pre + p for p in I['rem']]
        elif I['rem']: rem = strong(pre + I['rem'], pre + I['weak'] if I['weak'] else st + th)
        if isinstance(I['imperf'], str): impf = pre + I['imperf']
    if base == 'fare' or k == 'fare': rem = [pre + p for p in P('feci facesti fece facemmo faceste fecero')]
    if pre and k == 'fare': out['pres'][2] = pre + 'fà'; imp = pre + 'fà'
    if pre and k == 'dire': imp = pre + 'dici'
    if pre and k in ('tenere','venire') and len(pre) > 0: pass
    g = out['cong']; out['cong'] = [g[0]]*3 + g[1:]
    if re.search('gnare$', base): pass
    out['imperf'] = [impf + e for e in E['imperf']] if not (I and isinstance(I['imperf'], list)) else I['imperf']
    out['fut'] = [fst + e for e in E['fut']]; out['cond'] = [fst + e for e in E['cond']]; out['rem'] = rem
    voi = {'essere':'siate','avere':'abbiate','sapere':'sappiate'}.get(base, out['pres'][4])
    out['imper'] = ['', imp, out['cong'][0], out['pres'][3], voi, '']
    return out

AUX = {'essere':P('sono sei è siamo siete sono'),'avere':P('ho hai ha abbiamo avete hanno')}
STO = P('sto stai sta stiamo state stanno'); STAVO = P('stavo stavi stava stavamo stavate stavano')
MI = P('mi ti si ci vi si'); ME = P('me te se ce ve se')
WEATHER = {'piovere', 'nevicare', 'grandinare', 'gelare', 'tuonare'}      # no subject, so no feminine
NOCONT = set('essere avere stare potere dovere volere sapere piacere dispiacere valere appartenere contenere sembrare bastare esistere parere'.split())
NOIMP = set('potere dovere volere piacere dispiacere sembrare bastare parere'.split())
MONO = {"va' / vai":'va',"da' / dai":'da',"sta' / stai":'sta',"fa' / fai":'fa',"di'":'di'}
def table(v):
    """v as in WORDS.md. Returns {tense: [6 forms]}; '' where a form is not used, [] where the tense is not used."""
    b = v['base']; s = conj(b, True if v.get('isc') else None); refl, cl, tail = v.get('refl'), v.get('clitic'), v.get('tail', '')
    s['prescont'] = [f"{a} {v['ger']}" for a in STO]; s['pastcont'] = [f"{a} {v['ger']}" for a in STAVO]
    if refl: pr = [f'{m} {cl}' for m in ME] if cl in ('ne', 'la') else MI
    elif cl: pr = [cl] * 6
    else: pr = [''] * 6
    pp = v['pp']; la = cl in ('la', 'ce la')
    if la or v.get('tail') == 'la pena': part = [pp[:-1] + 'a'] * 6
    elif b in WEATHER and v.get('persons') == '3s': part = [pp] * 6
    elif v['aux'] == 'essere': part = [pp + '/' + 'a'] * 3 + [pp[:-1] + 'i/e'] * 3
    else: part = [pp] * 6
    s['pp'] = [f'{a} {p}' for a, p in zip(AUX[v['aux']], part)]
    out = {}
    for t, f in s.items():
        if t == 'imper': continue
        out[t] = [f'{p} {x}'.strip() for p, x in zip(pr, f)]
        if t == 'pp' and la and v['aux'] == 'avere': out[t] = [p[:-1] + "'" + x for p, x in zip(pr, f)]
    out['pp'] = [x.replace('se ne è ', "se n'è ").replace('se la è ', "se l'è ") for x in out['pp']]
    im = s['imper']
    if refl or cl:
        enc = {'': P('ti si ci vi'), 'ne': ['tene','se ne','cene','vene'], 'la': ['tela','se la','cela','vela']}[cl if refl and cl in ('ne','la') else '']
        if refl:
            tu = MONO.get(im[1]); tu = tu + enc[0][0] + enc[0] if tu else im[1].split(' / ')[0] + enc[0]
            im = ['', tu, f'{enc[1]} {im[2]}', im[3] + enc[2], im[4] + enc[3], '']
        else: im = [''] * 6
    if b in NOIMP and not tail or v.get('persons') or b in ('valere',): im = [''] * 6
    out['imper'] = im if any(im) else []
    if (b in NOCONT and not refl) or cl in ('ci',) and b == 'volere' or (b == 'avere'): out['prescont'] = out['pastcont'] = []
    if tail: out = {t: [f'{x} {tail}' if x else '' for x in f] for t, f in out.items()}
    if v.get('persons'):
        keep = (2,) if v['persons'] == '3s' else (2, 5)
        out = {t: [x if i in keep else '' for i, x in enumerate(f)] for t, f in out.items()}
    return {t: out[t] for t in ('pres','prescont','pp','imperf','pastcont','fut','cond','cong','imper','rem')}
