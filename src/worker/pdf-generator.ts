interface DeliveryPDFData {
  delivery: {
    id: number;
    delivery_date: string;
    hash: string;
  };
  collaborator: {
    name: string;
    cpf: string;
    company: string;
    function: string;
  };
  items: Array<{
    epi_name: string;
    ca_number: string | null;
    quantity: number;
  }>;
  signature_data: string | null;
}

export async function generateDeliveryPDF(data: DeliveryPDFData): Promise<Uint8Array> {
  const PDFDocument = (await import('pdfkit')).default;
  
  return new Promise((resolve, reject) => {
    try {
      const doc = new PDFDocument({ size: 'A4', margin: 50 });
      const chunks: Uint8Array[] = [];

      doc.on('data', (chunk: Uint8Array) => chunks.push(chunk));
      doc.on('end', () => resolve(new Uint8Array(Buffer.concat(chunks))));
      doc.on('error', reject);

      // Header
      doc.fontSize(20).font('Helvetica-Bold').text('MECTRA', { align: 'center' });
      doc.fontSize(12).font('Helvetica').text('Controle de EPIs', { align: 'center' });
      doc.moveDown();
      
      doc.fontSize(16).font('Helvetica-Bold').text('COMPROVANTE DE ENTREGA DE EPI', { align: 'center' });
      doc.moveDown(2);

      // Delivery info
      doc.fontSize(10).font('Helvetica');
      doc.text(`Número da Entrega: #${data.delivery.id}`, 50, doc.y);
      doc.text(`Data: ${new Date(data.delivery.delivery_date).toLocaleDateString('pt-BR', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      })}`, 50, doc.y);
      doc.text(`Código de Verificação: ${data.delivery.hash.substring(0, 16).toUpperCase()}`, 50, doc.y);
      doc.moveDown(2);

      // Collaborator info
      doc.fontSize(12).font('Helvetica-Bold').text('DADOS DO COLABORADOR', 50, doc.y);
      doc.moveDown(0.5);
      
      doc.fontSize(10).font('Helvetica');
      doc.text(`Nome: ${data.collaborator.name}`, 50, doc.y);
      doc.text(`CPF: ${formatCPF(data.collaborator.cpf)}`, 50, doc.y);
      doc.text(`Empresa: ${data.collaborator.company}`, 50, doc.y);
      doc.text(`Função: ${data.collaborator.function}`, 50, doc.y);
      doc.moveDown(2);

      // Items table
      doc.fontSize(12).font('Helvetica-Bold').text('EQUIPAMENTOS ENTREGUES', 50, doc.y);
      doc.moveDown(0.5);

      const tableTop = doc.y;
      const tableLeft = 50;
      const colWidths = [300, 80, 80];

      // Table header
      doc.fontSize(10).font('Helvetica-Bold');
      doc.text('EPI', tableLeft, tableTop);
      doc.text('CA', tableLeft + colWidths[0], tableTop);
      doc.text('Qtd', tableLeft + colWidths[0] + colWidths[1], tableTop);
      
      doc.moveTo(tableLeft, tableTop + 15)
         .lineTo(tableLeft + colWidths[0] + colWidths[1] + colWidths[2], tableTop + 15)
         .stroke();

      let currentY = tableTop + 25;

      // Table rows
      doc.fontSize(9).font('Helvetica');
      data.items.forEach((item) => {
        doc.text(item.epi_name, tableLeft, currentY, { width: colWidths[0] - 10 });
        doc.text(item.ca_number || '-', tableLeft + colWidths[0], currentY);
        doc.text(item.quantity.toString(), tableLeft + colWidths[0] + colWidths[1], currentY);
        currentY += 20;
      });

      doc.moveTo(tableLeft, currentY)
         .lineTo(tableLeft + colWidths[0] + colWidths[1] + colWidths[2], currentY)
         .stroke();

      currentY += 30;

      // Declaration
      doc.moveDown(3);
      doc.fontSize(9).font('Helvetica');
      doc.text(
        'Declaro ter recebido os equipamentos de proteção individual (EPIs) listados acima, em perfeito estado de conservação, ' +
        'e estou ciente de minhas responsabilidades quanto ao uso adequado e conservação dos mesmos, conforme as normas de ' +
        'segurança do trabalho e legislação vigente.',
        50,
        doc.y,
        { align: 'justify', width: 495 }
      );
      doc.moveDown(3);

      // Signature
      if (data.signature_data) {
        try {
          const signatureY = doc.y;
          
          // Add signature image
          const base64Data = data.signature_data.split(',')[1] || data.signature_data;
          const signatureBuffer = new Uint8Array(Buffer.from(base64Data, 'base64'));
          
          doc.image(signatureBuffer, 50, signatureY, { 
            width: 200, 
            height: 80,
            fit: [200, 80]
          });
          
          doc.moveDown(6);
        } catch (error) {
          console.error('Error adding signature to PDF:', error);
          doc.moveDown(4);
        }
      } else {
        doc.moveDown(4);
      }

      doc.moveTo(50, doc.y)
         .lineTo(300, doc.y)
         .stroke();
      
      doc.moveDown(0.5);
      doc.fontSize(9).text(`${data.collaborator.name}`, 50, doc.y, { width: 250, align: 'center' });
      doc.fontSize(8).text(`CPF: ${formatCPF(data.collaborator.cpf)}`, 50, doc.y, { width: 250, align: 'center' });

      // Footer
      doc.fontSize(7).font('Helvetica').fillColor('#666666');
      doc.text(
        `Documento gerado eletronicamente em ${new Date().toLocaleDateString('pt-BR')} às ${new Date().toLocaleTimeString('pt-BR')}`,
        50,
        doc.page.height - 50,
        { align: 'center', width: 495 }
      );

      doc.end();
    } catch (error) {
      reject(error);
    }
  });
}

function formatCPF(cpf: string): string {
  return cpf.replace(/(\d{3})(\d{3})(\d{3})(\d{2})/, '$1.$2.$3-$4');
}
