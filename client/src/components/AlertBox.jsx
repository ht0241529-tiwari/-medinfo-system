const typeConfig = {
  danger: { className: 'bg-rose-50 text-rose-700 border-rose-200', icon: '🚫' },
  warning: { className: 'bg-amber-50 text-amber-700 border-amber-200', icon: '⚠️' },
  caution: { className: 'bg-blue-50 text-blue-700 border-blue-200', icon: '☀️' },
  pregnancy: { className: 'bg-pink-50 text-pink-700 border-pink-200', icon: '🤰' },
  info: { className: 'bg-slate-50 text-slate-700 border-slate-200', icon: 'ℹ️' },
  success: { className: 'bg-emerald-50 text-emerald-700 border-emerald-200', icon: '✅' },
};

const AlertBox = ({ type = 'warning', message, title }) => {
  const cfg = typeConfig[type] || typeConfig.warning;
  return (
    <div className={`p-4 rounded border flex gap-3 items-start ${cfg.className}`}>
      <span className="text-xl shrink-0">{cfg.icon}</span>
      <div>
        {title && <p className="font-bold mb-1 text-sm">{title}</p>}
        <p className="text-sm leading-relaxed">{message}</p>
      </div>
    </div>
  );
};

export default AlertBox;
