#!/bin/zsh
# App Store screenshots in every language (docs/ASO.md "Screenshots"): seeds the coloured pictures into the simulator
# app's database, captures the ten screens with the app in each language, composes them (compose.py) and restores the
# database as it was.
#
# Needs: the iPad Pro 13-inch (M4) simulator booted and turned landscape, no season showing (store shots show the
# plain meadow: shoot outside the season windows in content/seasons, or move them aside for the shoot), a development build of the app on it (the
# ?demo= links are development-only), the dev server running, and a Python with Pillow.
#
# Usage: SIM_UDID=<device> DEV_URL=<the expo dev-client link> PY=<python with Pillow> WORK=<empty dir> tools/store/shots.sh
#   then: npx tsx tools/store/colorize.ts $WORK/seed tools/store/colors.json must have been run first (seed.json).
# Writes store/ios/ipad-13/ (English, U.S.) and store/ios/ipad-13-<code>/ for the others.
set -u
R=$(cd "$(dirname "$0")/../.." && pwd)
SP=$WORK
D=$SIM_UDID
APP=app.littlecolorworld.ios
U=$DEV_URL
DB="$(xcrun simctl get_app_container $D $APP data)/Documents/SQLite/little-color-world.db"
cd $R
xcrun simctl terminate $D $APP 2>/dev/null
mkdir -p $SP/dbb; rm -f $SP/dbb/*(N); for x in "" -wal -shm; do [ -f "$DB$x" ] && cp "$DB$x" $SP/dbb/; done
python3 - "$SP" "$DB" "$R" <<'PY'
import json, sys, sqlite3
SP, DB, R = sys.argv[1], sys.argv[2], sys.argv[3]
MARK_C, MARK_U = 1, 4102444800000
db=sqlite3.connect(DB); n=0
def art(id_, kind, page, ver, state, status='in_progress'):
    global n
    db.execute("INSERT OR REPLACE INTO artwork (id,kind,page_id,page_version,state_json,status,created_at,updated_at) VALUES (?,?,?,?,?,?,?,?)",
               (id_, kind, page, ver, json.dumps(state), status, MARK_C, MARK_U)); n+=1
for row in json.load(open(f'{SP}/seed/seed.json')):
    art(f"shot-{row['pageId']}", 'coloring', row['pageId'], row['pageVersion'], {'v':2,'fills':row['fills'],'strokes':row['strokes']})
it=next(i for i in json.load(open(f'{R}/content/numbers.json')) if i['id']=='number-flower-birdie')
parts=list(it['parts'].items()); done=dict(parts[:max(1,len(parts)*2//3)])
fills={k:{'type':'solid','color':it['palette'][v-1]} for k,v in done.items() if k!='background'}
page=json.load(open(f"{R}/content/pages/{it['pageId']}.json"))
art('shot-number-flower-birdie','coloring','number:number-flower-birdie',page['version'],{'v':2,'fills':fills,'strokes':[]})
art('trace:trace-picture-dino-15','tracing','trace-picture-dino-15',1,{'v':2,'stroke':2,'progress':250})
rubs=[[150,250,900,230,150,330,900,320,180,410,880,400,200,480,860,470]]
db.execute("INSERT OR REPLACE INTO activity_progress (activity,item_id,item_version,state_json,completed,updated_at) VALUES ('reveal','reveal-ocean-turtle',1,?,0,1)",(json.dumps({'v':1,'rubs':rubs}),)); n+=1
db.execute("INSERT INTO preferences (key,value) VALUES ('music','on') ON CONFLICT(key) DO UPDATE SET value='on'")
# No NEW badges in the shots (a test download may have left some); the database is restored afterwards.
for t in ('new_page', 'new_item'):
    try: db.execute(f'DELETE FROM {t}')
    except sqlite3.OperationalError: pass
db.commit(); print(n,'rows seeded')
PY
for pair in "en-US|en-US" "en-GB|en-GB" "es-MX|es-MX" "de-DE|de-DE" "fr-FR|fr-FR" "pt-BR|pt-BR" "ja|ja-JP" "ko|ko-KR" "zh-Hant|zh-Hant-TW"; do
  code=${pair%%|*}; apple=${pair#*|}
  RAW=$SP/raw-$code; mkdir -p $RAW
  xcrun simctl terminate $D $APP 2>/dev/null
  xcrun simctl launch $D $APP -AppleLanguages "($apple)" >/dev/null; sleep 2
  xcrun simctl openurl $D "$U"; sleep 18
  for shot in "home|" "color|color/dino-03" "themes|themes" "number|numbers/number-flower-birdie" "reveal|reveal/reveal-ocean-turtle" "dots|dots/dots-christmas-tree?demo=8" "trace|trace/trace-picture-dino-15" "puzzle|puzzle/puzzle-animal-01?demo=3" "pairs|pairs?demo=2" "unicorn|color/unicorn-14"; do
    name=${shot%%|*}; url=${shot#*|}
    xcrun simctl openurl $D "littlecolorworld:///"; sleep 2
    xcrun simctl openurl $D "littlecolorworld:///$url"; sleep 9
    xcrun simctl io $D screenshot $RAW/s.png >/dev/null 2>&1
    sips -r 90 $RAW/s.png --out $RAW/$name.png >/dev/null
  done
  rm -f $RAW/s.png
  if [ $code = en-US ]; then OUT=$R/store/ios/ipad-13; else OUT=$R/store/ios/ipad-13-$code; fi
  $PY tools/store/compose.py $RAW $OUT $code >/dev/null && echo "$code done"
done
xcrun simctl terminate $D $APP 2>/dev/null
rm -f "$DB-wal" "$DB-shm"; cp $SP/dbb/* "$(dirname $DB)/"
xcrun simctl launch $D $APP >/dev/null; sleep 2; xcrun simctl openurl $D "$U"
echo restored
