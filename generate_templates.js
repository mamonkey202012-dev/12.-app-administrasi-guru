import fs from 'fs';
import path from 'path';
import XLSX from 'xlsx';

const dir = './public/templates';
if (!fs.existsSync(dir)){
    fs.mkdirSync(dir, { recursive: true });
}

const data = [
  ['NAMA SISWA', 'JENIS KELAMIN', 'NISN', 'AGAMA', 'TEMPAT LAHIR', 'TANGGAL LAHIR', 'ALAMAT', 'NAMA AYAH', 'NAMA IBU', 'HP ORTU'],
  ['Ahmad Fauzi', 'L', '0012345678', 'Islam', 'Jakarta', '2012-05-15', 'Jl. Merdeka No. 1', 'Budi Santoso', 'Siti Rahma', '08123456789'],
  ['Siti Aminah', 'P', '0012345679', 'Islam', 'Bandung', '2012-08-20', 'Jl. Mawar No. 5', 'Joko Widodo', 'Ani Maryani', '08198765432'],
  ['Budi Pratama', 'L', '0012345680', 'Kristen', 'Surabaya', '2012-03-10', 'Jl. Pemuda No. 12', 'Agus Pratama', 'Dewi Lestari', '08134567890']
];

const wb = XLSX.utils.book_new();
const ws = XLSX.utils.aoa_to_sheet(data);

ws['!cols'] = [
  { wch: 25 },
  { wch: 15 },
  { wch: 15 },
  { wch: 12 },
  { wch: 18 },
  { wch: 15 },
  { wch: 30 },
  { wch: 20 },
  { wch: 20 },
  { wch: 16 }
];

XLSX.utils.book_append_sheet(wb, ws, 'Data Siswa');
XLSX.writeFile(wb, path.join(dir, 'Template_Import_Siswa.xlsx'));

const csvLines = data.map(row => row.map(cell => `"${cell}"`).join(';')).join('\n');
fs.writeFileSync(path.join(dir, 'Template_Import_Siswa.csv'), '\uFEFF' + csvLines, 'utf8');

console.log('Templates created successfully in public/templates!');
