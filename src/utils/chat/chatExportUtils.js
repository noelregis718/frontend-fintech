import { jsPDF } from 'jspdf';
import { toast } from 'react-hot-toast';

export const downloadChatMessage = (content, format = 'pdf') => {
  if (!content) return;
  
  try {
    if (format === 'pdf') {
      const doc = new jsPDF();
      const splitText = doc.splitTextToSize(content, 180);
      doc.text(splitText, 10, 10);
      doc.save('AnkFin-Chat-Response.pdf');
      toast.success('Downloaded as PDF');
    } else if (format === 'md') {
      const blob = new Blob([content], { type: 'text/markdown' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'AnkFin-Chat-Response.md';
      a.click();
      URL.revokeObjectURL(url);
      toast.success('Downloaded as Markdown');
    } else if (format === 'doc') {
      const blob = new Blob([content], { type: 'application/msword' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'AnkFin-Chat-Response.doc';
      a.click();
      URL.revokeObjectURL(url);
      toast.success('Downloaded as Word');
    }
  } catch (err) {
    console.error('Download failed:', err);
    toast.error('Download failed. Please try again.');
  }
};
