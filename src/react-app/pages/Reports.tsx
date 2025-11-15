import Layout from "@/react-app/components/Layout";
import { useState, useEffect } from "react";
import { Calendar, Download, Filter, Loader2 } from "lucide-react";

interface ReportStats {
  totalDeliveries: number;
  pendingSignatures: number;
  expiredSignatures: number;
  lowStockEPIs: number;
  expiringEPIs: number;
}

interface DeliveryReport {
  month: string;
  count: number;
}

export default function ReportsPage() {
  const [isLoading, setIsLoading] = useState(true);
  const [stats, setStats] = useState<ReportStats>({
    totalDeliveries: 0,
    pendingSignatures: 0,
    expiredSignatures: 0,
    lowStockEPIs: 0,
    expiringEPIs: 0,
  });
  const [monthlyDeliveries, setMonthlyDeliveries] = useState<DeliveryReport[]>([]);
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");

  useEffect(() => {
    fetchReportData();
  }, []);

  const fetchReportData = async () => {
    try {
      const [deliveriesRes, episRes] = await Promise.all([
        fetch("/api/deliveries"),
        fetch("/api/epis"),
      ]);

      const deliveries = await deliveriesRes.json();
      const epis = await episRes.json();

      // Calculate stats
      const pending = deliveries.filter(
        (d: { signature_status: string }) => d.signature_status === "pending"
      ).length;

      const expired = deliveries.filter(
        (d: { signature_status: string }) => d.signature_status === "expired"
      ).length;

      const lowStock = epis.filter((e: { quantity: number }) => e.quantity < 10).length;

      const today = new Date();
      const expiring = epis.filter((e: { expiration_date: string | null }) => {
        if (!e.expiration_date) return false;
        const exp = new Date(e.expiration_date);
        const daysUntil = Math.floor((exp.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
        return daysUntil > 0 && daysUntil <= 30;
      }).length;

      setStats({
        totalDeliveries: deliveries.length,
        pendingSignatures: pending,
        expiredSignatures: expired,
        lowStockEPIs: lowStock,
        expiringEPIs: expiring,
      });

      // Calculate monthly deliveries
      const monthlyData: Record<string, number> = {};
      deliveries.forEach((d: { delivery_date: string }) => {
        const date = new Date(d.delivery_date);
        const monthKey = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
        monthlyData[monthKey] = (monthlyData[monthKey] || 0) + 1;
      });

      const monthlyArray = Object.entries(monthlyData)
        .map(([month, count]) => ({ month, count }))
        .sort((a, b) => b.month.localeCompare(a.month))
        .slice(0, 6);

      setMonthlyDeliveries(monthlyArray);
    } catch (error) {
      console.error("Error fetching report data:", error);
    } finally {
      setIsLoading(false);
    }
  };

  const exportToCSV = async () => {
    try {
      const response = await fetch("/api/deliveries");
      const deliveries = await response.json();

      const csv = [
        ["ID", "Colaborador", "Data", "Tipo", "Status"].join(","),
        ...deliveries.map((d: {
          id: number;
          collaborator_name: string;
          delivery_date: string;
          signature_type: string;
          signature_status: string;
        }) => [
          d.id,
          d.collaborator_name,
          new Date(d.delivery_date).toLocaleDateString("pt-BR"),
          d.signature_type === "local" ? "Local" : "Remota",
          d.signature_status === "signed" ? "Assinado" : d.signature_status === "pending" ? "Pendente" : "Expirado",
        ].join(",")),
      ].join("\n");

      const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
      const link = document.createElement("a");
      link.href = URL.createObjectURL(blob);
      link.download = `relatorio_entregas_${new Date().toISOString().split("T")[0]}.csv`;
      link.click();
    } catch (error) {
      console.error("Error exporting CSV:", error);
      alert("Erro ao exportar relatório");
    }
  };

  const formatMonth = (monthStr: string) => {
    const [year, month] = monthStr.split("-");
    const date = new Date(parseInt(year), parseInt(month) - 1);
    return date.toLocaleDateString("pt-BR", { month: "long", year: "numeric" });
  };

  if (isLoading) {
    return (
      <Layout>
        <div className="flex justify-center items-center h-full">
          <Loader2 className="w-8 h-8 text-[#009e60] animate-spin" />
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="p-6 md:p-8">
        <div className="mb-6 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <h2 className="text-3xl font-bold text-[#00264d]">Relatórios</h2>
            <p className="text-gray-600 mt-1">Análises e estatísticas do sistema</p>
          </div>
          <button
            onClick={exportToCSV}
            className="flex items-center gap-2 bg-[#009e60] hover:bg-[#008050] text-white font-semibold py-3 px-6 rounded-lg shadow-lg transition-all"
          >
            <Download className="w-5 h-5" />
            Exportar CSV
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-8">
          <div className="bg-white rounded-xl shadow-md p-6">
            <h3 className="text-sm font-medium text-gray-600 mb-2">Total de Entregas</h3>
            <p className="text-3xl font-bold text-[#00264d]">{stats.totalDeliveries}</p>
          </div>

          <div className="bg-white rounded-xl shadow-md p-6">
            <h3 className="text-sm font-medium text-gray-600 mb-2">Assinaturas Pendentes</h3>
            <p className="text-3xl font-bold text-yellow-600">{stats.pendingSignatures}</p>
          </div>

          <div className="bg-white rounded-xl shadow-md p-6">
            <h3 className="text-sm font-medium text-gray-600 mb-2">Links Expirados</h3>
            <p className="text-3xl font-bold text-red-600">{stats.expiredSignatures}</p>
          </div>

          <div className="bg-white rounded-xl shadow-md p-6">
            <h3 className="text-sm font-medium text-gray-600 mb-2">EPIs - Estoque Baixo</h3>
            <p className="text-3xl font-bold text-orange-600">{stats.lowStockEPIs}</p>
          </div>

          <div className="bg-white rounded-xl shadow-md p-6">
            <h3 className="text-sm font-medium text-gray-600 mb-2">EPIs Vencendo (30 dias)</h3>
            <p className="text-3xl font-bold text-purple-600">{stats.expiringEPIs}</p>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-white rounded-xl shadow-md p-6">
            <h3 className="text-xl font-bold text-[#00264d] mb-4">Entregas por Mês</h3>
            {monthlyDeliveries.length === 0 ? (
              <p className="text-gray-500 text-center py-8">Nenhuma entrega registrada</p>
            ) : (
              <div className="space-y-3">
                {monthlyDeliveries.map((item) => (
                  <div key={item.month} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                    <div className="flex items-center gap-2">
                      <Calendar className="w-5 h-5 text-[#009e60]" />
                      <span className="font-medium text-gray-700">{formatMonth(item.month)}</span>
                    </div>
                    <span className="text-2xl font-bold text-[#00264d]">{item.count}</span>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="bg-white rounded-xl shadow-md p-6">
            <h3 className="text-xl font-bold text-[#00264d] mb-4">Filtros de Período</h3>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Data Inicial
                </label>
                <input
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#009e60] focus:border-transparent"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Data Final
                </label>
                <input
                  type="date"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#009e60] focus:border-transparent"
                />
              </div>

              <button
                onClick={() => {
                  setStartDate("");
                  setEndDate("");
                }}
                className="w-full flex items-center justify-center gap-2 px-6 py-3 border border-gray-300 text-gray-700 font-semibold rounded-lg hover:bg-gray-50 transition-all"
              >
                <Filter className="w-5 h-5" />
                Limpar Filtros
              </button>
            </div>
          </div>
        </div>
      </div>
    </Layout>
  );
}
