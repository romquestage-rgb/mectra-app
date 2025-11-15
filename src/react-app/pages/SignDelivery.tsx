import { useState, useEffect } from "react";
import { useParams } from "react-router";
import { CheckCircle, XCircle, Loader2 } from "lucide-react";
import SignatureCanvas from "@/react-app/components/SignatureCanvas";

interface DeliveryData {
  id: number;
  collaborator_name: string;
  delivery_date: string;
  signature_status: string;
  items: Array<{
    epi_name: string;
    quantity: number;
  }>;
}

export default function SignDeliveryPage() {
  const { hash } = useParams();
  const [isLoading, setIsLoading] = useState(true);
  const [delivery, setDelivery] = useState<DeliveryData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [showSignature, setShowSignature] = useState(false);
  const [success, setSuccess] = useState(false);

  useEffect(() => {
    fetchDelivery();
  }, [hash]);

  const fetchDelivery = async () => {
    try {
      const response = await fetch(`/api/deliveries/sign/${hash}`);
      
      if (!response.ok) {
        if (response.status === 404) {
          setError("Link de assinatura inválido ou expirado");
        } else if (response.status === 410) {
          setError("Este documento já foi assinado");
        } else {
          setError("Erro ao carregar informações da entrega");
        }
        setIsLoading(false);
        return;
      }

      const data = await response.json();
      setDelivery(data);
    } catch (err) {
      setError("Erro ao conectar com o servidor");
    } finally {
      setIsLoading(false);
    }
  };

  const handleSignatureSave = async (signatureData: string) => {
    try {
      const response = await fetch(`/api/deliveries/sign/${hash}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ signature_data: signatureData }),
      });

      if (response.ok) {
        setSuccess(true);
        setShowSignature(false);
      } else {
        alert("Erro ao salvar assinatura");
      }
    } catch (err) {
      alert("Erro ao conectar com o servidor");
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-[#00264d] to-[#003d6b] flex items-center justify-center">
        <Loader2 className="w-12 h-12 text-white animate-spin" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-[#00264d] to-[#003d6b] flex items-center justify-center p-4">
        <div className="bg-white rounded-xl shadow-2xl p-8 max-w-md w-full text-center">
          <XCircle className="w-16 h-16 text-red-500 mx-auto mb-4" />
          <h1 className="text-2xl font-bold text-gray-900 mb-2">Erro</h1>
          <p className="text-gray-600">{error}</p>
        </div>
      </div>
    );
  }

  if (success) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-[#00264d] to-[#003d6b] flex items-center justify-center p-4">
        <div className="bg-white rounded-xl shadow-2xl p-8 max-w-md w-full text-center">
          <CheckCircle className="w-16 h-16 text-green-500 mx-auto mb-4" />
          <h1 className="text-2xl font-bold text-gray-900 mb-2">Assinatura Confirmada!</h1>
          <p className="text-gray-600 mb-6">
            Sua assinatura foi registrada com sucesso. O comprovante de entrega foi gerado e enviado para o almoxarifado.
          </p>
          <p className="text-sm text-gray-500">
            Você pode fechar esta página.
          </p>
        </div>
      </div>
    );
  }

  if (showSignature) {
    return (
      <SignatureCanvas
        onSave={handleSignatureSave}
        onCancel={() => setShowSignature(false)}
      />
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#00264d] to-[#003d6b] flex items-center justify-center p-4">
      <div className="bg-white rounded-xl shadow-2xl p-8 max-w-2xl w-full">
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold text-[#00264d] mb-2">MECTRA</h1>
          <p className="text-gray-600">Assinatura de Entrega de EPI</p>
        </div>

        <div className="mb-8">
          <h2 className="text-xl font-bold text-gray-900 mb-4">Informações da Entrega</h2>
          
          <div className="space-y-3 bg-gray-50 rounded-lg p-4">
            <div>
              <span className="text-sm text-gray-600 font-medium">Colaborador:</span>
              <p className="text-gray-900 font-semibold">{delivery?.collaborator_name}</p>
            </div>
            
            <div>
              <span className="text-sm text-gray-600 font-medium">Data da Entrega:</span>
              <p className="text-gray-900">
                {delivery?.delivery_date && new Date(delivery.delivery_date).toLocaleDateString('pt-BR')}
              </p>
            </div>
          </div>
        </div>

        <div className="mb-8">
          <h3 className="text-lg font-bold text-gray-900 mb-3">EPIs Recebidos</h3>
          <div className="border border-gray-200 rounded-lg overflow-hidden">
            <table className="w-full">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700">EPI</th>
                  <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700">Quantidade</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {delivery?.items.map((item, index) => (
                  <tr key={index}>
                    <td className="px-4 py-3 text-sm text-gray-900">{item.epi_name}</td>
                    <td className="px-4 py-3 text-sm text-gray-900">{item.quantity}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-6">
          <p className="text-sm text-blue-900">
            <strong>Atenção:</strong> Ao assinar este documento, você confirma o recebimento dos EPIs listados acima
            e declara estar ciente de suas responsabilidades quanto ao uso e conservação destes equipamentos.
          </p>
        </div>

        <button
          onClick={() => setShowSignature(true)}
          className="w-full bg-[#009e60] hover:bg-[#008050] text-white font-bold py-4 px-6 rounded-lg shadow-lg transition-all"
        >
          Assinar Documento
        </button>
      </div>
    </div>
  );
}
