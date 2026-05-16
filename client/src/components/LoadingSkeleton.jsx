const LoadingSkeleton = ({ type = 'card', count = 3 }) => {
  if (type === 'card') {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {Array.from({ length: count }).map((_, i) => (
          <div key={i} className="bg-white rounded border border-slate-200 p-6 flex flex-col gap-4">
            <div className="animate-pulse bg-slate-200 h-5 w-3/4 rounded-md" />
            <div className="animate-pulse bg-slate-200 h-4 w-1/2 rounded-md" />
            <div className="animate-pulse bg-slate-200 h-3 w-full rounded-md" />
            <div className="animate-pulse bg-slate-200 h-3 w-5/6 rounded-md" />
            <div className="animate-pulse bg-slate-200 h-10 w-full rounded mt-4" />
          </div>
        ))}
      </div>
    );
  }

  if (type === 'detail') {
    return (
      <div className="flex flex-col gap-6">
        <div className="animate-pulse bg-slate-200 h-10 w-1/2 rounded-lg mb-4" />
        {Array.from({ length: 5 }).map((_, i) => (
          <div key={i} className="flex flex-col gap-2">
            <div className="animate-pulse bg-slate-200 h-5 w-1/3 rounded-md" />
            <div className="animate-pulse bg-slate-200 h-16 w-full rounded" />
          </div>
        ))}
      </div>
    );
  }

  if (type === 'list') {
    return (
      <div className="flex flex-col gap-4">
        {Array.from({ length: count }).map((_, i) => (
          <div key={i} className="bg-white rounded p-5 border border-slate-200 flex flex-col gap-3">
            <div className="animate-pulse bg-slate-200 h-5 w-3/5 rounded-md" />
            <div className="animate-pulse bg-slate-200 h-4 w-4/5 rounded-md" />
            <div className="animate-pulse bg-slate-200 h-10 w-full rounded-lg mt-2" />
          </div>
        ))}
      </div>
    );
  }

  return null;
};

export default LoadingSkeleton;
