import type { Plugin } from 'vite';
import ts from 'typescript';
import { version } from '../package.json';

const allowedAnomalies = ['monitor_merah_revisi_v99', 'pocong_lanyard_meeting'];
const addons = ['coworker-world', 'crisis-world', 'annex-world', 'office-rooms-world', 'room-doors', 'west-genset-world', 'campus-world', 'episode-world','outdoor-world'];
const exports = ['buildCoworkers', 'buildCrisisWorld', 'buildAnnexWorld', 'buildOfficeRooms', 'buildRoomDoors', 'buildWestGensetWorld', 'buildCampusWorld', 'buildEpisodeWorld','buildOutdoorWorld'];

/** A separate entry and module graph, not a URL flag hiding the paid game. */
export function publicDemoBuild(): Plugin {
  return {
    name: 'public-demo-content', enforce: 'pre',
    transformIndexHtml: { order: 'pre', handler(html) {
      return html.replace('/src/main.ts', '/src/public-demo.ts')
        .replace('Menyiapkan kantor…', 'Preparing the office…')
        .replace('Muat ulang</a>', 'Reload</a>')
        .replace('Aktifkan JavaScript untuk memainkan Lembur Terakhir.', 'Enable JavaScript to play Lembur Terakhir.')
        .replace(/<title>.*?<\/title>/, '<title>Lembur Terakhir — Free Demo</title>')
        .replace('href="./manifest.json"', 'href="./manifest-demo.json"')
        .replace('<link rel="stylesheet" href="/src/style.css" />', '')
        .replace(/(name="description"\s+content=")[^"]*"/, '$1Free demo of Lembur Terakhir. Explore an Indonesian office, spot anomalies and find your way home."');
    } },
    resolveId(source, importer) {
      if (!importer?.replace(/\\/g, '/').endsWith('/src/world.ts')) return;
      const index = addons.indexOf(source.replace('./', ''));
      if (index !== -1) return '\0demo-addon:' + index;
    },
    load(id) {
      if (!id.startsWith('\0demo-addon:')) return;
      const index = Number(id.split(':')[1]);
      return `export function ${exports[index]}(){const noop=()=>{};return {props:{},interactables:[],colliders:[],update:noop,reset:noop,setQuality:noop,setPatrol:noop,setState:noop,setBossActive:noop,setRoutineContext:noop,getCrewPosition:()=>null,getRoutineSnapshots:()=>[],getDoorHolds:()=>[],captureState:()=>null,restoreState:()=>true,toggle:()=>false,getStates:()=>[],restoreStates:noop}}`;
    },
    transform(code, id) {
      if (!id.replace(/\\/g, '/').endsWith('/src/anomalies.ts')) return;
      const source = ts.createSourceFile(id, code, ts.ScriptTarget.Latest, true);
      let raw: ts.ArrayLiteralExpression | undefined;
      const visit = (node: ts.Node) => {
        if (ts.isVariableDeclaration(node) && node.name.getText(source) === 'RAW_ANOMALIES' && node.initializer && ts.isArrayLiteralExpression(node.initializer)) raw = node.initializer;
        ts.forEachChild(node, visit);
      };
      visit(source);
      if (!raw) throw Error('Cannot find anomaly content; refusing to create a public demo.');
      const selected = raw.elements.filter(node => ts.isObjectLiteralExpression(node) && node.properties.some(prop =>
        ts.isPropertyAssignment(prop) && prop.name.getText(source) === 'id' && ts.isStringLiteral(prop.initializer) && allowedAnomalies.includes(prop.initializer.text)));
      if (selected.length !== allowedAnomalies.length) throw Error('Demo anomaly allowlist is incomplete.');
      return (code.slice(0, raw.getStart(source)) + '[' + selected.map(node => node.getText(source)).join(',\n') + ']' + code.slice(raw.end))
        .replace('[...RAW_ANOMALIES, ...ANNEX_ANOMALIES, ...WEST_ANOMALIES, ...CAMPUS_ANOMALIES, ...GHOST_ANOMALIES]', 'RAW_ANOMALIES')
        .replace(/^import \{ (?:ANNEX_ANOMALIES|WEST_ANOMALIES|CAMPUS_ANOMALIES|GHOST_ANOMALIES) \} from .*;\r?\n/gm, '');
    },
    generateBundle(_options, bundle) {
      const modules = Object.values(bundle).flatMap(chunk => chunk.type === 'chunk' ? Object.keys(chunk.modules) : []);
      const forbidden = ['main.ts', 'ui.ts', 'story.ts', 'finale.ts', 'west-anomalies.ts', 'campus-anomalies.ts', 'ghost-world.ts', 'ghost-encounters.ts', 'annex-anomalies.ts', ...addons.map(x => x + '.ts')];
      const leaks = modules.filter(id => forbidden.some(name => id.replace(/\\/g, '/').endsWith('/src/' + name)));
      if (leaks.length) throw Error('Full-game modules leaked into public demo: ' + leaks.join(', '));
      this.emitFile({ type: 'asset', fileName: 'demo-content-manifest.json', source: JSON.stringify({ edition:'demo', version, floors:4, areas:['office'], anomalies:allowedAnomalies, fullGameIncluded:false }, null, 2) });
      // Keep installed demos pointed at this build, even without query parameters.
      this.emitFile({type:'asset',fileName:'manifest-demo.json',source:JSON.stringify({id:'./demo',name:'Lembur Terakhir — Demo',short_name:'Lembur Demo',start_url:'./',scope:'./',display:'standalone',theme_color:'#14271e',background_color:'#07120f',icons:[{src:'./icon-192.png',sizes:'192x192',type:'image/png'},{src:'./icon-512.png',sizes:'512x512',type:'image/png'}]}, null, 2)});
    },
  };
}
