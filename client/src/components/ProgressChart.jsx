import { ResponsiveContainer, LineChart, Line, XAxis, YAxis, Tooltip, CartesianGrid } from 'recharts';

const ProgressChart = ({ data }) => {
  const formatted = data.map((item) => ({
    ...item,
    dateLabel: new Date(item.date).toLocaleDateString()
  }));

  return (
    <div className="w-full h-64">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={formatted}>
          <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
          <XAxis dataKey="dateLabel" tick={{ fontSize: 12, fill: '#0f172a' }} />
          <YAxis tick={{ fontSize: 12, fill: '#090a0aff' }} domain={['auto', 'auto']} />
          <Tooltip
            contentStyle={{ color: '#0f172a' }}
            formatter={(value, _name, props) => [
              value,
              props.dataKey === 'weight'
                ? 'Peso (kg)'
                : props.dataKey === 'reps'
                ? 'Repeticiones'
                : props.dataKey === 'rpe'
                ? 'RPE'
                : 'RIR'
            ]}
          />
          <Line type="monotone" dataKey="weight" stroke="#6366f1" strokeWidth={2} dot={{ r: 3 }} name="Peso (kg)" />
          <Line type="monotone" dataKey="reps" stroke="#22d3ee" strokeWidth={2} dot={{ r: 3 }} name="Repeticiones" />
          <Line type="monotone" dataKey="rpe" stroke="#ef4444" strokeWidth={2} dot={{ r: 3 }} name="RPE" />
          <Line type="monotone" dataKey="rir" stroke="#10b981" strokeWidth={2} dot={{ r: 3 }} name="RIR" />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
};

export default ProgressChart;
