import { useEffect, useState } from 'react';
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table";
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { fetchAttendance } from '@/lib/biometric-api';
import { AttendanceRecord } from '@/lib/types';
import { User, CheckCircle, Clock, XCircle } from "lucide-react";

export default function FacultyDashboard() {
    const [attendanceRecords, setAttendanceRecords] = useState<AttendanceRecord[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const loadData = async () => {
            try {
                const records = await fetchAttendance();
                setAttendanceRecords(records);
            } catch (error) {
                console.error("Failed to fetch attendance:", error);
            } finally {
                setLoading(false);
            }
        };
        loadData();
    }, []);

    const getStatusBadge = (status: string) => {
        switch (status) {
            case 'present':
                return <Badge className="bg-green-500 hover:bg-green-600">Present</Badge>;
            case 'late':
                return <Badge className="bg-amber-500 hover:bg-amber-600">Late</Badge>;
            case 'absent':
                return <Badge variant="destructive">Absent</Badge>;
            default:
                return <Badge variant="secondary">{status}</Badge>;
        }
    };

    const getConfidenceColor = (score: number) => {
        if (score >= 0.9) return "text-green-600 font-bold";
        if (score >= 0.8) return "text-amber-600";
        return "text-destructive";
    };

    const todayRecords = attendanceRecords.filter(record => {
        const recordDate = new Date(record.timestamp);
        const today = new Date();
        return recordDate.getDate() === today.getDate() &&
            recordDate.getMonth() === today.getMonth() &&
            recordDate.getFullYear() === today.getFullYear();
    });

    return (
        <DashboardLayout title="Faculty Dashboard">
            <div className="space-y-6">
                <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
                    <Card>
                        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                            <CardTitle className="text-sm font-medium">Total Present</CardTitle>
                            <CheckCircle className="h-4 w-4 text-green-500" />
                        </CardHeader>
                        <CardContent>
                            <div className="text-2xl font-bold">{todayRecords.length}</div>
                            <p className="text-xs text-muted-foreground">Students present today</p>
                        </CardContent>
                    </Card>

                    {/* Placeholder stats */}
                    <Card>
                        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                            <CardTitle className="text-sm font-medium">Class Attendance</CardTitle>
                            <User className="h-4 w-4 text-blue-500" />
                        </CardHeader>
                        <CardContent>
                            <div className="text-2xl font-bold">85%</div>
                            <p className="text-xs text-muted-foreground">Average class attendance</p>
                        </CardContent>
                    </Card>
                </div>

                <Card>
                    <CardHeader>
                        <CardTitle>Today's Attendance Log</CardTitle>
                        <CardDescription>Real-time biometric verifications</CardDescription>
                    </CardHeader>
                    <CardContent>
                        {loading ? (
                            <div className="flex justify-center p-8">
                                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-gray-900"></div>
                            </div>
                        ) : todayRecords.length === 0 ? (
                            <div className="text-center py-8 text-muted-foreground">
                                No attendance records found for today.
                            </div>
                        ) : (
                            <Table>
                                <TableHeader>
                                    <TableRow>
                                        <TableHead>Time</TableHead>
                                        <TableHead>Student ID</TableHead>
                                        <TableHead>Status</TableHead>
                                        <TableHead>Confidence</TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {todayRecords.map((record) => (
                                        <TableRow key={record.id}>
                                            <TableCell className="font-medium">
                                                {new Date(record.timestamp).toLocaleTimeString()}
                                            </TableCell>
                                            <TableCell>{record.userId}</TableCell>
                                            <TableCell>{getStatusBadge(record.status)}</TableCell>
                                            <TableCell className={getConfidenceColor(record.verificationScore)}>
                                                {(record.verificationScore * 100).toFixed(1)}%
                                            </TableCell>
                                        </TableRow>
                                    ))}
                                </TableBody>
                            </Table>
                        )}
                    </CardContent>
                </Card>
            </div>
        </DashboardLayout>
    );
}
