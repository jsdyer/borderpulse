import json,shutil
from common import validate
from reconcile import replay
from xml.sax.saxutils import escape

def assemble(root,stage):
    current=validate(json.loads((root/'data/current.json').read_text()))
    history=json.loads((root/'data/history.json').read_text())
    observations=json.loads((root/'data/observations.json').read_text())
    check=replay(root,current,history,observations)
    shutil.copytree(root/'data',stage/'data')
    shutil.copytree(root/'archive',stage/'archive')
    for name, data in [('observations',observations),('history',history),('reconciliation',check)]:
        (stage/'data'/(name+'.json')).write_text(json.dumps(data, separators=(',',':'))+'\n')
    print('Checked', check['captures'], 'captures and', check['unique_reports'], 'distinct reports')
    tool=json.loads((root/'tool.json').read_text());url='https://coolcode.ca/'+tool['id']+'/'
    items=[]
    for entry in reversed(history[-52:]):
        detail='Initial baseline' if entry['initial'] else f"{entry['added']} added, {entry['changed']} changed, {entry['removed']} removed from the selected dataset"
        items.append('<item><title>'+escape(entry['captured_at']+' · '+detail)+'</title><link>'+url+'</link><guid>'+url+entry['file']+'</guid><description>'+escape(entry['coverage'])+'</description></item>')
    (stage/'feed.xml').write_text('<?xml version="1.0" encoding="UTF-8"?><rss version="2.0"><channel><title>'+escape(tool['title']+' · snapshot diary')+'</title><link>'+url+'</link><description>New captures and observed changes; baseline is not a historical event.</description>'+''.join(items)+'</channel></rss>')
