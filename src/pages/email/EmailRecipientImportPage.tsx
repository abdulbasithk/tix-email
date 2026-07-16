import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery, useMutation } from '@tanstack/react-query';
import { 
  ArrowLeft, 
  Upload, 
  Settings2, 
  CheckCircle, 
  AlertTriangle, 
  FolderPlus,
  Loader,
  AlertCircle
} from 'lucide-react';
import api from '@/services/api';

export default function EmailRecipientImportPage() {
  const navigate = useNavigate();
  const [file, setFile] = useState<File | null>(null);
  const [loadingPreview, setLoadingPreview] = useState(false);
  const [headers, setHeaders] = useState<string[]>([]);
  const [previewRows, setPreviewRows] = useState<any[]>([]);
  
  // Mapping state: System field -> Excel header name
  const [emailCol, setEmailCol] = useState('');
  const [nameCol, setNameCol] = useState('');
  const [phoneCol, setPhoneCol] = useState('');
  const [companyCol, setCompanyCol] = useState('');
  const [groupCol, setGroupCol] = useState('');
  const [selectedGroup, setSelectedGroup] = useState('');

  const [importResult, setImportResult] = useState<any | null>(null);
  const [errorMsg, setErrorMsg] = useState('');

  // Fetch groups for assignment dropdown
  const { data: groups = [] } = useQuery({
    queryKey: ['email-groups'],
    queryFn: async () => {
      const res = await api.get('/email/groups');
      return res.data.data;
    }
  });

  // Dynamic template CSV generator download handler
  const downloadCSVTemplate = () => {
    const csvContent = "email,name,phone,company,group\nrecipient1@example.com,John Doe,+62812345678,Example Corp,VIP Customers\nrecipient2@example.com,Jane Smith,,Other Corp,Newsletter Group\n";
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", "recipient_import_template.csv");
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Handle file select & preview headers
  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files || e.target.files.length === 0) return;
    const selectedFile = e.target.files[0];
    setFile(selectedFile);
    setLoadingPreview(true);
    setErrorMsg('');
    setImportResult(null);

    const formData = new FormData();
    formData.append('file', selectedFile);

    try {
      const res = await api.post('/email/recipients/import-preview', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      const data = res.data.data;
      setHeaders(data.headers);
      setPreviewRows(data.previewRows);

      // Smart defaults matching headers
      const lowerHeaders = data.headers.map((h: string) => h.toLowerCase());
      
      const findHeader = (keywords: string[]) => {
        const foundIdx = lowerHeaders.findIndex((h: string) => keywords.some(k => h.includes(k)));
        return foundIdx !== -1 ? data.headers[foundIdx] : '';
      };

      setEmailCol(findHeader(['email', 'mail']));
      setNameCol(findHeader(['name', 'nama', 'full']));
      setPhoneCol(findHeader(['phone', 'telp', 'hp', 'mobile']));
      setCompanyCol(findHeader(['company', 'perusahaan', 'office']));
      setGroupCol(findHeader(['group', 'segment', 'kategori', 'tag', 'kelompok', 'groups']));

    } catch (err: any) {
      console.error(err);
      setErrorMsg(err.response?.data?.message || 'Failed to parse spreadsheet headers. Make sure you uploaded a valid CSV or Excel file.');
      setFile(null);
    } finally {
      setLoadingPreview(false);
    }
  };

  // Run import mutation
  const importMutation = useMutation({
    mutationFn: async () => {
      if (!file) return;
      const formData = new FormData();
      formData.append('file', file);
      formData.append('groupId', selectedGroup);
      
      const columnMap = {
        email: emailCol,
        name: nameCol,
        phone: phoneCol,
        company: companyCol,
        group: groupCol
      };
      formData.append('columnMap', JSON.stringify(columnMap));

      const res = await api.post('/email/recipients/import', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      return res.data.data;
    },
    onSuccess: (data) => {
      setImportResult(data);
      setFile(null);
      setHeaders([]);
      setPreviewRows([]);
    },
    onError: (err: any) => {
      setErrorMsg(err.response?.data?.message || 'Import process failed');
    }
  });

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex items-center gap-3">
        <button 
          onClick={() => navigate('/recipients')}
          className="rounded-lg border border-slate-800 bg-slate-900 p-2 text-slate-400 hover:bg-slate-800 hover:text-slate-200 transition-colors"
        >
          <ArrowLeft className="h-5 w-5" />
        </button>
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-slate-100">Import Contacts</h1>
          <p className="text-sm text-slate-400 mt-1">Upload CSV or Excel sheets and map headers dynamically.</p>
        </div>
      </div>

      {/* Instruction Panel */}
      {!importResult && (
        <div className="rounded-xl border border-indigo-500/20 bg-indigo-500/5 p-6 space-y-3">
          <h3 className="text-sm font-bold text-indigo-400 flex items-center gap-2">
            <AlertCircle className="h-5 w-5 shrink-0" />
            Import Guidelines & Instructions
          </h3>
          <ul className="list-disc pl-5 text-xs text-slate-400 space-y-2">
            <li><strong>Required Fields</strong>: You must map at least one column to the <strong>Email Address</strong> system field.</li>
            <li><strong>Dynamic Group Assignment</strong>: If you map a column to the <strong>Group / Segmentation</strong> field, recipients in each row will automatically be assigned to the group name specified in that row. If the group does not exist in the database, it will be automatically created.</li>
            <li><strong>Spreadsheet Uniqueness</strong>: Rows are imported uniquely by the combination of <strong>Email, Name, and Group</strong>. If you specify the same email in two different groups, that recipient will be correctly associated with both target groups.</li>
            <li><strong>Custom Variable Extensibility</strong>: Any unmapped columns will be stored inside the recipient's <code>customFields</code> database attributes. You can dynamically insert them into email templates via tags (e.g. <code>{"{{your_column_name}}"}</code>).</li>
          </ul>
        </div>
      )}

      {errorMsg && (
        <div className="rounded-lg bg-red-500/10 border border-red-500/20 p-4 text-xs text-red-400 flex items-center gap-3">
          <AlertCircle className="h-5 w-5 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Step 1: File Upload */}
      {!file && !importResult && (
        <div className="rounded-xl border border-dashed border-slate-800 bg-slate-900/10 p-12 text-center flex flex-col items-center">
          {loadingPreview ? (
            <div className="space-y-4 py-8">
              <Loader className="h-10 w-10 text-indigo-500 animate-spin mx-auto" />
              <p className="text-sm text-slate-300">Reading spreadsheet contents...</p>
            </div>
          ) : (
            <>
              <div className="rounded-lg p-3 bg-slate-900 border border-slate-800 mb-4">
                <Upload className="h-8 w-8 text-indigo-400 animate-bounce" />
              </div>
              <h3 className="text-lg font-semibold text-slate-200">Select Audience Spreadsheet</h3>
              <p className="text-xs text-slate-500 mt-1 max-w-sm">
                Supports Excel (.xlsx, .xls) and CSV files. File must include a header row containing email addresses.
              </p>
              <div className="flex flex-wrap items-center justify-center gap-4 mt-6">
                <button
                  type="button"
                  onClick={downloadCSVTemplate}
                  className="rounded-lg border border-slate-800 bg-slate-900 px-4 py-2.5 text-xs font-semibold text-slate-300 hover:bg-slate-800 transition-colors"
                >
                  Download CSV Template
                </button>
                <label className="cursor-pointer rounded-lg bg-indigo-600 px-4 py-2.5 text-xs font-semibold text-white hover:bg-indigo-700 transition-colors">
                  Browse Files
                  <input
                    type="file"
                    accept=".csv,.xlsx,.xls"
                    onChange={handleFileChange}
                    className="hidden"
                  />
                </label>
              </div>
            </>
          )}
        </div>
      )}

      {/* Step 2: Columns Mapping Interface */}
      {file && headers.length > 0 && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Mapping configuration */}
          <div className="lg:col-span-1 space-y-6 rounded-xl border border-slate-800 bg-slate-900/40 p-6 shadow-xl h-fit">
            <h3 className="text-md font-semibold text-slate-200 flex items-center gap-2">
              <Settings2 className="h-5 w-5 text-indigo-400" />
              Column Mapping
            </h3>
            
            <div className="space-y-4">
              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-400">Email Address (System Field) *</label>
                <select
                  value={emailCol}
                  onChange={(e) => setEmailCol(e.target.value)}
                  className="w-full rounded-lg border border-slate-800 bg-slate-950 px-3 py-2 text-xs text-slate-200 focus:border-indigo-500 focus:outline-none"
                >
                  <option value="">-- Choose Column --</option>
                  {headers.map(h => <option key={h} value={h}>{h}</option>)}
                </select>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-400">Full Name (System Field)</label>
                <select
                  value={nameCol}
                  onChange={(e) => setNameCol(e.target.value)}
                  className="w-full rounded-lg border border-slate-800 bg-slate-950 px-3 py-2 text-xs text-slate-200 focus:border-indigo-500 focus:outline-none"
                >
                  <option value="">-- Unmapped --</option>
                  {headers.map(h => <option key={h} value={h}>{h}</option>)}
                </select>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-400">Phone Number (System Field)</label>
                <select
                  value={phoneCol}
                  onChange={(e) => setPhoneCol(e.target.value)}
                  className="w-full rounded-lg border border-slate-800 bg-slate-950 px-3 py-2 text-xs text-slate-200 focus:border-indigo-500 focus:outline-none"
                >
                  <option value="">-- Unmapped --</option>
                  {headers.map(h => <option key={h} value={h}>{h}</option>)}
                </select>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-400">Company Name (System Field)</label>
                <select
                  value={companyCol}
                  onChange={(e) => setCompanyCol(e.target.value)}
                  className="w-full rounded-lg border border-slate-800 bg-slate-950 px-3 py-2 text-xs text-slate-200 focus:border-indigo-500 focus:outline-none"
                >
                  <option value="">-- Unmapped --</option>
                  {headers.map(h => <option key={h} value={h}>{h}</option>)}
                </select>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-400">Group / Segmentation (Row Field)</label>
                <select
                  value={groupCol}
                  onChange={(e) => setGroupCol(e.target.value)}
                  className="w-full rounded-lg border border-slate-800 bg-slate-950 px-3 py-2 text-xs text-slate-200 focus:border-indigo-500 focus:outline-none"
                >
                  <option value="">-- Unmapped --</option>
                  {headers.map(h => <option key={h} value={h}>{h}</option>)}
                </select>
              </div>

              <div className="space-y-1 pt-4 border-t border-slate-800">
                <label className="text-xs font-semibold text-slate-400 flex items-center gap-1.5">
                  <FolderPlus className="h-4 w-4 text-indigo-400" /> Default Fallback Group (Optional)
                </label>
                <select
                  value={selectedGroup}
                  onChange={(e) => setSelectedGroup(e.target.value)}
                  className="w-full rounded-lg border border-slate-800 bg-slate-950 px-3 py-2 text-xs text-slate-200 focus:border-indigo-500 focus:outline-none"
                >
                  <option value="">-- No Default Group --</option>
                  {groups.map((g: any) => <option key={g.id} value={g.id}>{g.name}</option>)}
                </select>
              </div>
            </div>

            <button
              onClick={() => importMutation.mutate()}
              disabled={!emailCol || importMutation.isPending}
              className="w-full flex items-center justify-center gap-2 rounded-lg bg-indigo-600 py-2.5 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-50 transition-colors"
            >
              {importMutation.isPending && <Loader className="h-4 w-4 animate-spin" />}
              Import Recipients
            </button>
          </div>

          {/* Spreadsheet Preview Grid */}
          <div className="lg:col-span-2 space-y-4 rounded-xl border border-slate-800 bg-slate-900/40 p-6 shadow-xl overflow-hidden flex flex-col justify-between">
            <div>
              <h3 className="text-md font-semibold text-slate-200 mb-4">First Row Preview</h3>
              <div className="overflow-x-auto rounded-lg border border-slate-850 bg-slate-950">
                <table className="w-full text-left text-xs text-slate-400 border-collapse">
                  <thead className="bg-slate-900 border-b border-slate-800 font-semibold text-slate-300">
                    <tr>
                      {headers.map((h) => <th key={h} className="px-4 py-3">{h}</th>)}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-900">
                    {previewRows.map((row, idx) => (
                      <tr key={idx} className="hover:bg-slate-900/20">
                        {headers.map((h) => <td key={h} className="px-4 py-3 truncate max-w-[150px]">{row[h] || '-'}</td>)}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
            <p className="text-[10px] text-slate-500 mt-4 leading-relaxed">
              * Columns not mapped to standard system fields will be automatically parsed and stored inside the recipient's <code>customFields</code> database payload for variables insertion support.
            </p>
          </div>
        </div>
      )}

      {/* Step 3: Import Results */}
      {importResult && (
        <div className="space-y-6">
          <div className="rounded-xl border border-slate-800 bg-slate-900/40 p-8 shadow-xl">
            <h3 className="text-lg font-semibold text-slate-200 mb-6 flex items-center gap-2">
              <CheckCircle className="h-6 w-6 text-emerald-400" />
              Import Completed Successfully
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-4 gap-6 mb-8">
              <div className="rounded-lg bg-slate-950 border border-slate-850 p-4 text-center">
                <p className="text-xs text-slate-500 uppercase font-medium">New Imported</p>
                <p className="text-2xl font-bold text-emerald-400 mt-1">{importResult.imported}</p>
              </div>
              <div className="rounded-lg bg-slate-950 border border-slate-855 p-4 text-center">
                <p className="text-xs text-slate-500 uppercase font-medium">Updated Duplicates</p>
                <p className="text-2xl font-bold text-indigo-400 mt-1">{importResult.duplicates}</p>
              </div>
              <div className="rounded-lg bg-slate-950 border border-slate-850 p-4 text-center">
                <p className="text-xs text-slate-500 uppercase font-medium">Invalid Formats</p>
                <p className="text-2xl font-bold text-rose-400 mt-1">{importResult.invalid}</p>
              </div>
              <div className="rounded-lg bg-slate-950 border border-slate-850 p-4 text-center">
                <p className="text-xs text-slate-500 uppercase font-medium">Total Rows Checked</p>
                <p className="text-2xl font-bold text-slate-300 mt-1">{importResult.totalRows}</p>
              </div>
            </div>

            {importResult.errors && importResult.errors.length > 0 && (
              <div className="space-y-3 pt-6 border-t border-slate-800">
                <h4 className="text-sm font-semibold text-slate-300 flex items-center gap-2">
                  <AlertTriangle className="h-4.5 w-4.5 text-rose-400" />
                  Import Diagnostics & Format Warnings
                </h4>
                <div className="overflow-x-auto max-h-60 border border-slate-850 bg-slate-950 rounded-lg">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead className="bg-slate-900 border-b border-slate-800 text-slate-400">
                      <tr>
                        <th className="px-4 py-2">Row Number</th>
                        <th className="px-4 py-2">Email Address</th>
                        <th className="px-4 py-2">Failure Details</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-900 text-slate-300">
                      {importResult.errors.map((err: any, idx: number) => (
                        <tr key={idx}>
                          <td className="px-4 py-2 font-mono text-slate-500">Row {err.row}</td>
                          <td className="px-4 py-2 font-medium">{err.email || 'N/A'}</td>
                          <td className="px-4 py-2 text-rose-400">{err.reason}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            <button
              onClick={() => navigate('/recipients')}
              className="mt-6 rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700 transition-colors"
            >
              Back to Recipient list
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
