import Layout from "@/react-app/components/Layout";
import { Users, Package, FileText, AlertTriangle } from "lucide-react";
import { useNavigate } from "react-router";
import { useEffect, useState } from "react";

export default function DashboardPage() {
  const navigate = useNavigate();
  const [collaboratorsCount, setCollaboratorsCount] = useState(0);
  const [episCount, setEpisCount] = useState(0);
  const [lowStockCount, setLowStockCount] = useState(0);
  const [expiredCount, setExpiredCount] = useState(0);
  const [deliveriesCount, setDeliveriesCount] = useState(0);
  const [pendingSignatures, setPendingSignatures] = useState(0);

  useEffect(() => {
    fetchStats();
  }, []);

  const fetchStats = async () => {
    try {
      const [collaboratorsRes, episRes, deliveriesRes] = await Promise.all([
        fetch("/api/collaborators"),
        fetch("/api/epis"),
        fetch("/api/deliveries"),
      ]);

      const collaborators = await collaboratorsRes.json();
      const epis = await episRes.json();
      const deliveries = await deliveriesRes.json();

      setCollaboratorsCount(collaborators.length);
      setEpisCount(epis.length);

      // Count EPIs with low stock (less than 10 units)
      const lowStock = epis.filter((epi: { quantity: number }) => epi.quantity < 10).length;
      setLowStockCount(lowStock);

      // Count expired EPIs
      const today = new Date();
      const expired = epis.filter((epi: { expiration_date: string | null }) => {
        if (!epi.expiration_date) return false;
        return new Date(epi.expiration_date) < today;
      }).length;
      setExpiredCount(expired);

      // Count deliveries and pending signatures
      setDeliveriesCount(deliveries.length);
      const pending = deliveries.filter(
        (d: { signature_status: string }) => d.signature_status === "pending"
      ).length;
      setPendingSignatures(pending);
    } catch (error) {
      console.error("Error fetching stats:", error);
    }
  };

  const stats = [
    {
      title: "Colaboradores",
      value: collaboratorsCount.toString(),
      icon: Users,
      color: "bg-blue-500",
      path: "/collaborators",
    },
    {
      title: "EPIs Cadastrados",
      value: episCount.toString(),
      icon: Package,
      color: "bg-green-500",
      path: "/epis",
    },
    {
      title: "Total de Entregas",
      value: deliveriesCount.toString(),
      icon: FileText,
      color: "bg-purple-500",
      path: "/deliveries",
    },
    {
      title: "Assinaturas Pendentes",
      value: pendingSignatures.toString(),
      icon: AlertTriangle,
      color: "bg-yellow-500",
      path: "/deliveries",
    },
    {
      title: "Estoque Baixo",
      value: lowStockCount.toString(),
      icon: Package,
      color: "bg-orange-500",
      path: "/epis",
    },
    {
      title: "EPIs Vencidos",
      value: expiredCount.toString(),
      icon: AlertTriangle,
      color: "bg-red-500",
      path: "/epis",
    },
  ];

  return (
    <Layout>
      <div className="p-6 md:p-8">
        <div className="mb-8">
          <h2 className="text-3xl font-bold text-[#00264d]">Dashboard</h2>
          <p className="text-gray-600 mt-1">Visão geral do sistema MECTRA</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-8">
          {stats.map((stat) => {
            const Icon = stat.icon;
            return (
              <button
                key={stat.title}
                onClick={() => navigate(stat.path)}
                className="bg-white rounded-xl shadow-md p-6 hover:shadow-xl transition-all transform hover:scale-105"
              >
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-gray-600 font-medium">{stat.title}</p>
                    <p className="text-3xl font-bold text-[#00264d] mt-2">{stat.value}</p>
                  </div>
                  <div className={`${stat.color} rounded-full p-3`}>
                    <Icon className="w-6 h-6 text-white" />
                  </div>
                </div>
              </button>
            );
          })}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-white rounded-xl shadow-md p-6">
            <h3 className="text-xl font-bold text-[#00264d] mb-4">Atividades Recentes</h3>
            <div className="text-center py-8 text-gray-500">
              Nenhuma atividade registrada
            </div>
          </div>

          <div className="bg-white rounded-xl shadow-md p-6">
            <h3 className="text-xl font-bold text-[#00264d] mb-4">Alertas do Sistema</h3>
            <div className="text-center py-8 text-gray-500">
              Nenhum alerta no momento
            </div>
          </div>
        </div>
      </div>
    </Layout>
  );
}
