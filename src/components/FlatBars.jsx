// Shown while the 3D scene loads, and on devices without WebGL.
export default function FlatBars({ step }) {
  return (
    <div className="flat-bars">
      {step.list.map((item, index) => {
        const active = step.at !== null && (index === step.at || index === step.at + 1);
        const state = active ? step.kind : index >= step.last ? "sorted" : "idle";
        return (
          <span key={item.id} data-state={state} style={{ height: `${20 + item.value * 0.75}%` }}>
            {item.value}
          </span>
        );
      })}
    </div>
  );
}
