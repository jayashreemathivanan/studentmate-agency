export default function Bars({ data }) {
  const max = Math.max(1, ...data.map((d) => d.value));
  return (
    <div className="bars">
      {data.map((d) => (
        <div className="barrow" key={d.label}>
          <span className="barlabel">{d.label}</span>
          <div className="bartrack"><div className="barfill" style={{ width: (d.value / max) * 100 + "%" }} /></div>
          <span className="barval">{d.value}</span>
        </div>
      ))}
    </div>
  );
}
