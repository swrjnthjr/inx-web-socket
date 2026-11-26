import {
  CategoryScale,
  Chart as ChartJS,
  Legend,
  LinearScale,
  LineElement,
  PointElement,
  Title,
  Tooltip,
} from "chart.js";
import { useEffect, useRef, useState } from "react";
import { Line } from "react-chartjs-2";

// Register required Chart.js components
ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
);

const TOPICS = ["INFY", "TCS", "RELIANCE", "HDFCBANK"];
const MAX_POINTS = 50;

const App = () => {
  const [selectedTopic, setSelectedTopic] = useState("INFY");
  const [prices, setPrices] = useState([]);

  const socketRef = useRef(null);
  const activeTopicRef = useRef(selectedTopic);
  activeTopicRef.current = selectedTopic;

  // 1. Open WebSocket once on mount
  useEffect(() => {
    const socket = new WebSocket("ws://localhost:8080");
    socketRef.current = socket;

    socket.addEventListener("open", () => {
      socket.send(
        JSON.stringify({ action: "subscribe", topic: activeTopicRef.current }),
      );
    });

    socket.addEventListener("message", (event) => {
      const tick = JSON.parse(event.data);

      // Ignore any stale in-flight tick from a previous topic
      if (tick.symbol !== activeTopicRef.current) return;

      setPrices((prev) => [
        ...prev.slice(-(MAX_POINTS - 1)),
        { price: tick.price, time: tick.timestamp },
      ]);
    });

    return () => socket.close();
  }, []);

  // 2. Switch subscription whenever selectedTopic changes
  useEffect(() => {
    setPrices([]); // Clear previous instrument's chart history

    const socket = socketRef.current;
    if (socket && socket.readyState === WebSocket.OPEN) {
      socket.send(
        JSON.stringify({ action: "subscribe", topic: selectedTopic }),
      );
    }
  }, [selectedTopic]);

  return (
    <div>
      <div style={{ display: "flex", gap: "8px", marginBottom: "16px" }}>
        {TOPICS.map((topic) => (
          <button
            key={topic}
            onClick={() => setSelectedTopic(topic)}
            style={{ fontWeight: selectedTopic === topic ? "bold" : "normal" }}
          >
            {topic}
          </button>
        ))}
      </div>

      <h3>
        {selectedTopic}: ₹{prices.at(-1)?.price ?? "Loading..."}
      </h3>
      <LineChart prices={prices} />
    </div>
  );
};

export default App;

export function LineChart({ prices }) {
  // 1. Configure Chart Options
  const options = {
    responsive: true,
    animation: {
      duration: 0,
    },
    plugins: {
      legend: {
        display: false,
      },
      title: {
        display: true,
        text: "Stock price",
      },
    },
  };

  // 2. Define Chart Data
  const data = {
    labels: prices.map(({ time }) => new Date(time).toLocaleTimeString()),
    datasets: [
      {
        label: "2026 Sales ($)",
        data: prices.map(({ price }) => price),
        borderColor: "rgb(53, 162, 235)",
        backgroundColor: "rgba(53, 162, 235, 0.5)",
        tension: 0.3, // Adds a slight curve to the line (0 = straight lines)
      },
    ],
  };

  return <Line options={options} data={data} />;
}
