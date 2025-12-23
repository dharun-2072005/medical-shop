import { useEffect, useState } from "react";
import API from "../api";
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  Tooltip,
  Legend
} from "chart.js";
import { Bar } from "react-chartjs-2";

ChartJS.register(CategoryScale, LinearScale, BarElement, Tooltip, Legend);

export default function StockChart() {
  const [data, setData] = useState([]);

  useEffect(() => {
    API.get("/stock-chart").then(res => setData(res.data));
  }, []);

  const chartData = {
    labels: data.map(d => d.branch),
    datasets: [
      {
        label: "Total Stock",
        data: data.map(d => d.total_stock),
        backgroundColor: "#22c55e"
      }
    ]
  };

  return (
    <div>
      <h2>Stock per Branch</h2>
      <Bar data={chartData} />
    </div>
  );
}


const card = {
  background: "#fff",
  padding: 20,
  borderRadius: 10,
  boxShadow: "0 4px 10px rgba(0,0,0,0.1)"
};
