import fs from 'fs';
import path from 'path';

function walkDir(dir, callback) {
  fs.readdirSync(dir).forEach(f => {
    let dirPath = path.join(dir, f);
    let isDirectory = fs.statSync(dirPath).isDirectory();
    isDirectory ? walkDir(dirPath, callback) : callback(path.join(dir, f));
  });
}

const map = {
  'bg-surface-950': 'bg-slate-50',
  'bg-surface-900': 'bg-white',
  'bg-surface-800': 'bg-white',
  'text-slate-100': 'text-slate-900',
  'text-slate-200': 'text-slate-800',
  'text-slate-300': 'text-slate-700',
  'text-slate-400': 'text-slate-500',
  'text-slate-500': 'text-slate-400',
  'border-white/[0.04]': 'border-slate-200',
  'border-white/[0.06]': 'border-slate-200',
  'border-white/[0.08]': 'border-slate-200',
  'border-white/[0.1]': 'border-slate-200',
  'border-white/[0.12]': 'border-slate-200',
  'bg-white/[0.02]': 'bg-slate-50',
  'bg-white/[0.04]': 'bg-slate-100',
  'bg-white/[0.06]': 'bg-slate-100',
  'bg-white/5': 'bg-slate-100',
  'bg-white/10': 'bg-slate-200',
  'ring-white/10': 'ring-slate-200'
};

const keys = Object.keys(map).sort((a,b) => b.length - a.length);
const regex = new RegExp(keys.map(k => k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|'), 'g');

let count = 0;
walkDir('C:\\Users\\PcShop\\OneDrive\\Desktop\\startUPS\\Fintracker\\c-erp\\apps\\core\\src', function(filePath) {
  if (filePath.endsWith('.tsx') || filePath.endsWith('.ts')) {
    const fileContent = fs.readFileSync(filePath, 'utf8');
    const newContent = fileContent.replace(regex, match => map[match]);
    if (newContent !== fileContent) {
      fs.writeFileSync(filePath, newContent, 'utf8');
      count++;
    }
  }
});
console.log('Successfully updated ' + count + ' files.');
