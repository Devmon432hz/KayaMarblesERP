import { Bar, BarChart, CartesianGrid, Legend, Line, LineChart, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

export default function DashboardCharts(props) {
  if (props.type === "line") {
    return (
      <div className="chart">
        <ResponsiveContainer width="100%" height={240}>
          <LineChart data={props.data}>
            <CartesianGrid stroke="#2f3d56" />
            <XAxis dataKey={props.x} />
            <YAxis />
            <Tooltip />
            <Legend />
            <Line type="monotone" dataKey={props.y} stroke="#3e7ad8" />
          </LineChart>
        </ResponsiveContainer>
      </div>
    );
  }

  if (props.type === "bar") {
    return (
      <div className="chart">
        <ResponsiveContainer width="100%" height={240}>
          <BarChart data={props.data}>
            <CartesianGrid stroke="#2f3d56" />
            <XAxis dataKey={props.x} />
            <YAxis />
            <Tooltip />
            <Legend />
            <Bar dataKey={props.y} fill="#16a34a" />
          </BarChart>
        </ResponsiveContainer>
      </div>
    );
  }

  return (
    <div className="chart">
      <ResponsiveContainer width="100%" height={240}>
        <PieChart>
          <Pie data={props.data} nameKey={props.nameKey} dataKey={props.valueKey} outerRadius={80} fill="#8884d8" />
          <Tooltip />
          <Legend />
        </PieChart>
      </ResponsiveContainer>
    </div>
  );
}
