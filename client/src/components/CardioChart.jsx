import { ResponsiveContainer, LineChart, Line, XAxis, YAxis, Tooltip, CartesianGrid } from 'recharts';

const CardioChart = ({ data }) => {
  const formatted = data.map((item) => ({ ...item, dateLabel: new Date(item.date).toLocaleDateString() }));

  return (
    <div className="w-full h-64">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={formatted}>
          <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
          <XAxis dataKey="dateLabel" tick={{ fontSize: 12, fill: '#0f172a' }} />
          <YAxis tick={{ fontSize: 12, fill: '#475569' }} domain={['auto', 'auto']} />
          <Tooltip
            contentStyle={{ color: '#0f172a' }}
            formatter={(value, _name, props) => {
              if (props.dataKey === 'vo2') return [value, 'VO2'];
              if (props.dataKey === 'heartRate') return [value, 'Frecuencia cardiaca (ppm)'];
              return [value, props.dataKey];
            }}
          />
          <Line type="monotone" dataKey="vo2" stroke="#4ade80" strokeWidth={2} dot={{ r: 3 }} name="VO2" />
          <Line type="monotone" dataKey="heartRate" stroke="#f97316" strokeWidth={2} dot={{ r: 3 }} name="Frecuencia cardiaca (ppm)" />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
};

export default CardioChart;
