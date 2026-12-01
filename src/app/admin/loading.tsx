export default function AdminLoading() {
    return (
        <div className="container mx-auto py-12 px-4 space-y-6 animate-pulse">
            <div className="h-9 w-64 bg-slate-200 rounded-lg" />
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                <div className="h-28 bg-slate-200 rounded-xl" />
                <div className="h-28 bg-slate-200 rounded-xl" />
                <div className="h-28 bg-slate-200 rounded-xl" />
                <div className="h-28 bg-slate-200 rounded-xl" />
            </div>
            <div className="h-96 bg-slate-100 border border-slate-200 rounded-xl flex items-center justify-center text-slate-500 font-medium">
                Chargement du tableau de bord Administration...
            </div>
        </div>
    );
}
