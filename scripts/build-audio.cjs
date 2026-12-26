const esbuild=require('esbuild');esbuild.buildSync({entryPoints:['scripts/basic-pitch-worker.js'],outfile:'basic-pitch.worker.js',bundle:true,minify:true,platform:'browser',format:'iife',target:['chrome110','edge110']});esbuild.buildSync({entryPoints:['scripts/media-entry.js'],outfile:'offline-media.bundle.js',bundle:true,minify:true,platform:'browser',format:'iife',target:['chrome110','edge110']});

require('./build-hybrid-planner.cjs');
require('./build-view.cjs');
