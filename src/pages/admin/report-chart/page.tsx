import { useState, useEffect, useMemo, useRef } from 'react';
import AdminLayout from '../../../components/feature/AdminLayout';
import { supabase } from '../../../lib/supabase';
import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';
import {
    Chart as ChartJS,
    CategoryScale,
    LinearScale,
    PointElement,
    LineElement,
    BarElement,
    Title,
    Tooltip,
    Legend,
    Filler,
} from 'chart.js';
import { Line, Bar } from 'react-chartjs-2';

ChartJS.register(
    CategoryScale,
    LinearScale,
    PointElement,
    LineElement,
    BarElement,
    Title,
    Tooltip,
    Legend,
    Filler
);

interface MonthlyData {
    month: string;
    count: number;
}

const AdminReportChartPage = () => {
    const [allReports, setAllReports] = useState<any[]>([]);
    const [filteredReports, setFilteredReports] = useState<any[]>([]);
    const [monthlyData, setMonthlyData] = useState<MonthlyData[]>([]);
    const [loading, setLoading] = useState(true);
    const [chartType, setChartType] = useState<'line' | 'bar'>('bar');
    const [filterCategory, setFilterCategory] = useState('total');
    const [filterBarangay, setFilterBarangay] = useState('all');
    const [filterIncidentType, setFilterIncidentType] = useState('all');
    const [isExporting, setIsExporting] = useState(false);
    const reportRef = useRef<HTMLDivElement>(null);

    const BARANGAYS = [
        "Balacanas", "Dayawan", "Imelda", "Katipunan", "Kimaya",
        "Looc", "Poblacion 1", "Poblacion 2", "Poblacion 3", "San Martin", "Tambobong"
    ];

    const INCIDENT_TYPES = [
        "Low Pressure", "No Water", "Leak", "Water Quality", "Valve Issue"
    ];

    useEffect(() => {
        loadAllData();

        // Subscribe to real-time updates
        const reportsSubscription = supabase
            .channel('reports-chart-changes')
            .on('postgres_changes', { event: '*', schema: 'public', table: 'reports' }, () => {
                loadAllData();
            })
            .subscribe();

        return () => {
            reportsSubscription.unsubscribe();
        };
    }, []);

    // Filter logic whenever reports or filter states change
    useEffect(() => {
        applyFilters();
    }, [allReports, filterCategory, filterBarangay, filterIncidentType]);

    const loadAllData = async () => {
        try {
            // Get reports from the last 12 months
            const twelveMonthsAgo = new Date();
            twelveMonthsAgo.setMonth(twelveMonthsAgo.getMonth() - 11);
            twelveMonthsAgo.setDate(1); // Start of the month
            twelveMonthsAgo.setHours(0, 0, 0, 0);

            const { data: reports, error } = await supabase
                .from('reports')
                .select('created_at, status, barangay, incident_type')
                .gte('created_at', twelveMonthsAgo.toISOString());

            if (error) throw error;
            setAllReports(reports || []);
        } catch (error) {
            console.error('Error loading chart data:', error);
        } finally {
            setLoading(false);
        }
    };

    const applyFilters = () => {
        let filtered = [...allReports];

        // 1. Category Filter (match public-chart logic)
        if (filterCategory === 'approved') {
            filtered = filtered.filter(r => r.status === 'pending' || r.status === 'in_progress');
        } else if (filterCategory === 'resolved') {
            filtered = filtered.filter(r => r.status === 'resolved' || r.status === 'archived');
        } else {
            // "total" - exclude pending_review if necessary
            filtered = filtered.filter(r => ['pending', 'in_progress', 'resolved', 'archived'].includes(r.status));
        }

        // 2. Barangay Filter
        if (filterBarangay !== 'all') {
            filtered = filtered.filter(r => r.barangay === filterBarangay);
        }

        // 3. Incident Type Filter
        if (filterIncidentType !== 'all') {
            filtered = filtered.filter(r => r.incident_type === filterIncidentType);
        }

        setFilteredReports(filtered);
        processChartData(filtered);
    };

    const processChartData = (reports: any[]) => {
        const monthCounts: { [key: string]: number } = {};
        const currentDate = new Date();

        // Initialize last 12 months
        for (let i = 11; i >= 0; i--) {
            const date = new Date(currentDate.getFullYear(), currentDate.getMonth() - i, 1);
            const monthKey = date.toLocaleDateString('en-US', { year: 'numeric', month: 'short' });
            monthCounts[monthKey] = 0;
        }

        // Count reports by month
        reports.forEach((report) => {
            const date = new Date(report.created_at);
            const monthKey = date.toLocaleDateString('en-US', { year: 'numeric', month: 'short' });
            if (monthCounts.hasOwnProperty(monthKey)) {
                monthCounts[monthKey]++;
            }
        });

        // Convert to array format
        const chartData = Object.entries(monthCounts).map(([month, count]) => ({
            month,
            count,
        }));

        setMonthlyData(chartData);
    };

    const handleDownloadPDF = async () => {
        if (!reportRef.current) return;
        setIsExporting(true);
        try {
            const canvas = await html2canvas(reportRef.current, {
                scale: 2,
                useCORS: true,
                logging: false,
                backgroundColor: '#f9fafb', // Match gray-50
            });

            const imgData = canvas.toDataURL('image/png');
            const pdf = new jsPDF('p', 'mm', 'a4');
            const pdfWidth = pdf.internal.pageSize.getWidth();

            // Calculate height to maintain aspect ratio
            const imgProps = pdf.getImageProperties(imgData);
            const contentHeight = (imgProps.height * pdfWidth) / imgProps.width;

            // If content is longer than one page, we might need multiple pages, 
            // but for this report it should fit or we can scale it.
            pdf.addImage(imgData, 'PNG', 0, 0, pdfWidth, contentHeight);
            pdf.save(`V-Waterworks_Report_${new Date().toISOString().split('T')[0]}.pdf`);
        } catch (error) {
            console.error('Error generating PDF:', error);
            alert('Failed to generate PDF. Please try again.');
        } finally {
            setIsExporting(false);
        }
    };

    const chartData = useMemo(() => ({
        labels: monthlyData.map((d) => d.month),
        datasets: [
            {
                label: filterCategory === 'total' ? 'Total Reports' : filterCategory === 'approved' ? 'Approved Reports' : 'Resolved Reports',
                data: monthlyData.map((d) => d.count),
                backgroundColor: chartType === 'bar'
                    ? 'rgba(20, 184, 166, 0.8)'
                    : 'rgba(20, 184, 166, 0.2)',
                borderColor: 'rgba(20, 184, 166, 1)',
                borderWidth: 2,
                fill: chartType === 'line',
                tension: 0.4,
                pointBackgroundColor: 'rgba(20, 184, 166, 1)',
                pointBorderColor: '#fff',
                pointBorderWidth: 2,
                pointRadius: 5,
                pointHoverRadius: 7,
            },
        ],
    }), [monthlyData, chartType]);

    const chartOptions = useMemo(() => ({
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
            legend: {
                display: true,
                position: 'top' as const,
                labels: {
                    font: {
                        size: 14,
                        weight: 'bold' as const,
                    },
                    color: '#374151',
                    padding: 20,
                },
            },
            title: {
                display: false,
            },
            tooltip: {
                backgroundColor: 'rgba(0, 0, 0, 0.8)',
                padding: 12,
                titleFont: {
                    size: 14,
                    weight: 'bold' as const,
                },
                bodyFont: {
                    size: 13,
                },
                cornerRadius: 8,
            },
        },
        scales: {
            y: {
                beginAtZero: true,
                ticks: {
                    stepSize: 1,
                    font: {
                        size: 12,
                    },
                    color: '#6B7280',
                },
                grid: {
                    color: 'rgba(0, 0, 0, 0.05)',
                },
                title: {
                    display: true,
                    text: 'Number of Reports',
                    font: {
                        size: 14,
                        weight: 'bold' as const,
                    },
                    color: '#374151',
                },
            },
            x: {
                ticks: {
                    font: {
                        size: 12,
                    },
                    color: '#6B7280',
                },
                grid: {
                    display: false,
                },
                title: {
                    display: true,
                    text: 'Month',
                    font: {
                        size: 14,
                        weight: 'bold' as const,
                    },
                    color: '#374151',
                },
            },
        },
    }), []); // Options are static in this case

    if (loading) {
        return (
            <AdminLayout>
                <div className="flex items-center justify-center min-h-[60vh]">
                    <div className="text-center">
                        <div className="w-16 h-16 flex items-center justify-center mx-auto mb-4 bg-white rounded-2xl shadow-lg border border-gray-100">
                            <i className="ri-loader-4-line text-3xl text-aqua animate-spin"></i>
                        </div>
                        <p className="text-sm font-medium text-gray-600">Loading chart data...</p>
                    </div>
                </div>
            </AdminLayout>
        );
    }

    return (
        <AdminLayout>
            <div className="overflow-auto">
                <div className="p-6 lg:p-8 w-full max-w-[98%] mx-auto">
                    {/* Header */}
                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 mb-8">
                        <div>
                            <h1 className="font-serif font-bold text-ocean text-4xl mb-2">Report Chart</h1>
                            <p className="text-gray-600 font-medium">Visual representation of all reports over time</p>
                        </div>
                        <button
                            onClick={handleDownloadPDF}
                            disabled={isExporting}
                            className={`px-6 py-3 bg-ocean text-white rounded-xl font-bold transition-all duration-300 flex items-center gap-2 shadow-lg shadow-ocean/20 cursor-pointer hover:bg-ocean/90 ${isExporting ? 'opacity-70 cursor-wait' : ''}`}
                        >
                            {isExporting ? (
                                <>
                                    <i className="ri-loader-4-line animate-spin"></i>
                                    Generating...
                                </>
                            ) : (
                                <>
                                    <i className="ri-file-pdf-line"></i>
                                    Download Report (PDF)
                                </>
                            )}
                        </button>
                    </div>

                    {/* Filters Section */}
                    <div className="bg-white rounded-2xl shadow-md border border-gray-50 p-6 mb-8">
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                            <div className="space-y-2">
                                <label className="text-xs font-bold text-ocean uppercase tracking-widest flex items-center gap-2">
                                    <i className="ri-folder-open-line"></i> Category
                                </label>
                                <select
                                    value={filterCategory}
                                    onChange={(e) => setFilterCategory(e.target.value)}
                                    className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-aqua text-sm font-medium cursor-pointer"
                                >
                                    <option value="total">All Reports (Total)</option>
                                    <option value="approved">Approved Reports (Active)</option>
                                    <option value="resolved">Resolved Reports (Closed)</option>
                                </select>
                            </div>

                            <div className="space-y-2">
                                <label className="text-xs font-bold text-ocean uppercase tracking-widest flex items-center gap-2">
                                    <i className="ri-map-pin-line"></i> Barangay
                                </label>
                                <select
                                    value={filterBarangay}
                                    onChange={(e) => setFilterBarangay(e.target.value)}
                                    className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-aqua text-sm font-medium cursor-pointer"
                                >
                                    <option value="all">All Barangays</option>
                                    {BARANGAYS.map(b => (
                                        <option key={b} value={b}>{b}</option>
                                    ))}
                                </select>
                            </div>

                            <div className="space-y-2">
                                <label className="text-xs font-bold text-ocean uppercase tracking-widest flex items-center gap-2">
                                    <i className="ri-error-warning-line"></i> Incident Type
                                </label>
                                <select
                                    value={filterIncidentType}
                                    onChange={(e) => setFilterIncidentType(e.target.value)}
                                    className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-aqua text-sm font-medium cursor-pointer"
                                >
                                    <option value="all">All Incident Types</option>
                                    {INCIDENT_TYPES.map(t => (
                                        <option key={t} value={t}>{t}</option>
                                    ))}
                                </select>
                            </div>
                        </div>
                    </div>

                    {/* Stats Card */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 mb-8">
                        <div className="bg-white rounded-2xl p-6 shadow-md border border-gray-50 hover:shadow-lg transition-all duration-300">
                            <div className="flex items-start justify-between mb-4">
                                <div className="w-14 h-14 flex items-center justify-center bg-blue-50 rounded-2xl">
                                    <i className="ri-file-list-3-line text-blue-600 text-2xl"></i>
                                </div>
                                <span className="text-3xl font-bold text-ocean">{filteredReports.length}</span>
                            </div>
                            <h3 className="text-sm font-bold text-ocean mb-1">Total Reports</h3>
                            <p className="text-xs text-gray-500">Based on current filters</p>
                        </div>

                        <div className="bg-white rounded-2xl p-6 shadow-md border border-gray-50 hover:shadow-lg transition-all duration-300">
                            <div className="flex items-start justify-between mb-4">
                                <div className="w-14 h-14 flex items-center justify-center bg-green-50 rounded-2xl">
                                    <i className="ri-calendar-line text-green-600 text-2xl"></i>
                                </div>
                                <span className="text-3xl font-bold text-ocean">12</span>
                            </div>
                            <h3 className="text-sm font-bold text-ocean mb-1">Months Tracked</h3>
                            <p className="text-xs text-gray-500">Last 12 months of data</p>
                        </div>

                        <div className="bg-white rounded-2xl p-6 shadow-md border border-gray-50 hover:shadow-lg transition-all duration-300">
                            <div className="flex items-start justify-between mb-4">
                                <div className="w-14 h-14 flex items-center justify-center bg-orange-50 rounded-2xl">
                                    <i className="ri-line-chart-line text-orange-600 text-2xl"></i>
                                </div>
                                <span className="text-3xl font-bold text-ocean">
                                    {monthlyData.length > 0 ? (filteredReports.length / 12).toFixed(1) : 0}
                                </span>
                            </div>
                            <h3 className="text-sm font-bold text-ocean mb-1">Monthly Average</h3>
                            <p className="text-xs text-gray-500">Average filtered results</p>
                        </div>
                    </div>

                    {/* Chart Card */}
                    <div className="bg-white rounded-2xl shadow-md border border-gray-50 p-6 mb-8">
                        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
                            <div>
                                <h2 className="text-2xl font-bold text-ocean">Monthly Report Submissions</h2>
                                <p className="text-sm text-gray-500 mt-1">
                                    Showing {filterCategory === 'total' ? 'all' : filterCategory} reports
                                    in {filterBarangay === 'all' ? 'all barangays' : filterBarangay}
                                </p>
                            </div>
                            <div className="flex items-center gap-2 bg-gray-50 p-1.5 rounded-xl border border-gray-100">
                                <button
                                    onClick={() => setChartType('bar')}
                                    className={`px-5 py-2 rounded-lg text-sm font-bold transition-all duration-300 whitespace-nowrap cursor-pointer flex items-center gap-2 ${chartType === 'bar'
                                        ? 'bg-aqua text-white shadow-md shadow-aqua/20'
                                        : 'text-gray-500 hover:text-ocean'
                                        }`}
                                >
                                    <i className="ri-bar-chart-line"></i>
                                    Bar Chart
                                </button>
                                <button
                                    onClick={() => setChartType('line')}
                                    className={`px-5 py-2 rounded-lg text-sm font-bold transition-all duration-300 whitespace-nowrap cursor-pointer flex items-center gap-2 ${chartType === 'line'
                                        ? 'bg-aqua text-white shadow-md shadow-aqua/20'
                                        : 'text-gray-500 hover:text-ocean'
                                        }`}
                                >
                                    <i className="ri-line-chart-line"></i>
                                    Line Chart
                                </button>
                            </div>
                        </div>

                        <div className="h-[400px]">
                            {monthlyData.length === 0 ? (
                                <div className="flex flex-col items-center justify-center h-full">
                                    <div className="w-20 h-20 flex items-center justify-center bg-gray-50 rounded-full mb-4">
                                        <i className="ri-bar-chart-line text-4xl text-gray-300"></i>
                                    </div>
                                    <p className="text-lg font-bold text-ocean mb-1">No data available</p>
                                    <p className="text-sm text-gray-500">Reports will appear here once they are submitted</p>
                                </div>
                            ) : chartType === 'bar' ? (
                                <Bar data={chartData} options={chartOptions} />
                            ) : (
                                <Line data={chartData} options={chartOptions} />
                            )}
                        </div>
                    </div>

                    {/* Monthly Breakdown Table */}
                    <div className="bg-white rounded-2xl shadow-md border border-gray-50 overflow-hidden">
                        <div className="p-6 border-b border-gray-100 flex items-center justify-between">
                            <div>
                                <h2 className="text-2xl font-bold text-ocean">Monthly Breakdown</h2>
                                <p className="text-sm text-gray-500 mt-1">Detailed report counts by month</p>
                            </div>
                            <div className="w-12 h-12 flex items-center justify-center bg-aqua/10 rounded-xl">
                                <i className="ri-table-line text-aqua text-2xl"></i>
                            </div>
                        </div>
                        <div className="overflow-x-auto">
                            <table className="w-full">
                                <thead className="bg-gray-50/50">
                                    <tr>
                                        <th className="px-8 py-4 text-left text-xs font-bold text-ocean uppercase tracking-wider">
                                            Month
                                        </th>
                                        <th className="px-8 py-4 text-left text-xs font-bold text-ocean uppercase tracking-wider">
                                            Number of Reports
                                        </th>
                                        <th className="px-8 py-4 text-left text-xs font-bold text-ocean uppercase tracking-wider">
                                            Percentage Distribution
                                        </th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-gray-100">
                                    {monthlyData.map((data, index) => (
                                        <tr key={index} className="hover:bg-gray-50 transition-colors">
                                            <td className="px-8 py-5 whitespace-nowrap">
                                                <span className="text-sm font-bold text-ocean">{data.month}</span>
                                            </td>
                                            <td className="px-8 py-5 whitespace-nowrap">
                                                <span className="text-sm font-bold text-ocean">{data.count}</span>
                                            </td>
                                            <td className="px-8 py-5 whitespace-nowrap">
                                                <div className="flex items-center gap-4">
                                                    <div className="flex-1 bg-gray-100 rounded-full h-2.5 max-w-[240px]">
                                                        <div
                                                            className="bg-aqua h-2.5 rounded-full transition-all duration-700 shadow-sm shadow-aqua/20"
                                                            style={{
                                                                width: `${filteredReports.length > 0 ? (data.count / filteredReports.length) * 100 : 0}%`,
                                                            }}
                                                        ></div>
                                                    </div>
                                                    <span className="text-sm font-bold text-ocean min-w-[3rem]">
                                                        {filteredReports.length > 0 ? ((data.count / filteredReports.length) * 100).toFixed(1) : 0}%
                                                    </span>
                                                </div>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </div>
                </div>

                {/* Hidden Report Template for PDF Export */}
                <div
                    ref={reportRef}
                    className="fixed -left-[9999px] top-0 w-[1000px] bg-gray-50 p-12 overflow-hidden"
                    style={{ zIndex: -1 }}
                >
                    <div className="bg-white rounded-3xl p-10 shadow-sm border border-gray-100">
                        <div className="flex items-center justify-between mb-10 border-b border-gray-100 pb-8">
                            <div>
                                <div className="flex items-center gap-3 mb-2">
                                    <div className="w-10 h-10 bg-ocean rounded-xl flex items-center justify-center">
                                        <i className="ri-drop-fill text-white text-2xl"></i>
                                    </div>
                                    <h1 className="text-3xl font-bold text-ocean">V-Waterworks System</h1>
                                </div>
                                <p className="text-lg text-gray-500 font-medium ml-13">Analytics Summary Report</p>
                            </div>
                            <div className="text-right">
                                <p className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-1">DATE</p>
                                <p className="text-lg font-bold text-ocean">{new Date().toLocaleString()}</p>
                            </div>
                        </div>

                        <div className="mb-10 bg-gray-50/50 rounded-2xl p-8 border border-gray-100/50">
                            <h2 className="text-sm font-bold text-ocean uppercase tracking-widest mb-6 flex items-center gap-2">
                                <i className="ri-filter-3-line"></i> Report Filters
                            </h2>
                            <div className="grid grid-cols-3 gap-8">
                                <div className="space-y-1">
                                    <p className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">Category</p>
                                    <p className="text-base font-bold text-ocean capitalize">
                                        {filterCategory === 'total' ? 'All Reports' : filterCategory === 'approved' ? 'Active Reports' : 'Resolved Reports'}
                                    </p>
                                </div>
                                <div className="space-y-1">
                                    <p className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">Barangay</p>
                                    <p className="text-base font-bold text-ocean">{filterBarangay === 'all' ? 'All Barangays' : filterBarangay}</p>
                                </div>
                                <div className="space-y-1">
                                    <p className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">Incident Type</p>
                                    <p className="text-base font-bold text-ocean">{filterIncidentType === 'all' ? 'All Incident Types' : filterIncidentType}</p>
                                </div>
                            </div>
                        </div>

                        <div className="grid grid-cols-3 gap-6 mb-12">
                            <div className="bg-white rounded-2xl p-6 border border-gray-100 shadow-sm">
                                <div className="flex items-center gap-3 mb-3">
                                    <div className="w-10 h-10 bg-blue-50 rounded-xl flex items-center justify-center text-blue-600">
                                        <i className="ri-file-text-line"></i>
                                    </div>
                                    <p className="text-xs font-bold text-gray-500 uppercase">Total Reports</p>
                                </div>
                                <p className="text-3xl font-bold text-ocean">{filteredReports.length}</p>
                            </div>
                            <div className="bg-white rounded-2xl p-6 border border-gray-100 shadow-sm">
                                <div className="flex items-center gap-3 mb-3">
                                    <div className="w-10 h-10 bg-green-50 rounded-xl flex items-center justify-center text-green-600">
                                        <i className="ri-calendar-line"></i>
                                    </div>
                                    <p className="text-xs font-bold text-gray-500 uppercase">Months</p>
                                </div>
                                <p className="text-3xl font-bold text-ocean">12</p>
                            </div>
                            <div className="bg-white rounded-2xl p-6 border border-gray-100 shadow-sm">
                                <div className="flex items-center gap-3 mb-3">
                                    <div className="w-10 h-10 bg-orange-50 rounded-xl flex items-center justify-center text-orange-600">
                                        <i className="ri-line-chart-line"></i>
                                    </div>
                                    <p className="text-xs font-bold text-gray-500 uppercase">Avg/Month</p>
                                </div>
                                <p className="text-3xl font-bold text-ocean">{(filteredReports.length / 12).toFixed(1)}</p>
                            </div>
                        </div>

                        <div className="space-y-10">
                            {chartType === 'bar' ? (
                                <div className="bg-white rounded-2xl p-8 border border-gray-100 shadow-sm">
                                    <h3 className="text-lg font-bold text-ocean mb-6 flex items-center gap-2">
                                        <i className="ri-bar-chart-fill"></i> Monthly Submission Trends (Bar View)
                                    </h3>
                                    <div className="h-[350px]">
                                        <Bar data={chartData} options={{ ...chartOptions, animation: false }} />
                                    </div>
                                </div>
                            ) : (
                                <div className="bg-white rounded-2xl p-8 border border-gray-100 shadow-sm">
                                    <h3 className="text-lg font-bold text-ocean mb-6 flex items-center gap-2">
                                        <i className="ri-line-chart-line"></i> Monthly Submission Trends (Line View)
                                    </h3>
                                    <div className="h-[350px]">
                                        <Line data={chartData} options={{ ...chartOptions, animation: false }} />
                                    </div>
                                </div>
                            )}
                        </div>

                        <div className="mt-12 pt-8 border-t border-gray-100 text-center">
                            <p className="text-xs text-gray-400 font-medium">Villanueva Waterworks System - Official Data Report</p>
                        </div>
                    </div>
                </div>
            </div>
        </AdminLayout>
    );
};

export default AdminReportChartPage;
