import { useEffect, useMemo, useState } from 'react';
import { Calendar, Clock, CheckCircle, TrendingUp } from 'lucide-react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import { useAuth } from '@/contexts/AuthContext';
import { AttendanceRecord } from '@/lib/types';
import { fetchAttendance } from '@/lib/biometric-api';

const TODAY_SCHEDULE = [
  { id: 1, title: 'Mathematics', time: '09:00 - 10:30', room: 'Room 301', status: 'present' },
  { id: 2, title: 'Physics', time: '11:00 - 12:30', room: 'Lab 2', status: 'present' },
  { id: 3, title: 'Chemistry', time: '14:00 - 15:30', room: 'Lab 1', status: 'upcoming' },
  { id: 4, title: 'English', time: '16:00 - 17:30', room: 'Room 205', status: 'upcoming' },
];

export default function StudentDashboard() {
  const { user } = useAuth();
  const [attendanceRecords, setAttendanceRecords] = useState<AttendanceRecord[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  useEffect(() => {
    if (!user) return;

    setIsLoading(true);
    fetchAttendance(user.id)
      .then((records) => setAttendanceRecords(records))
      .catch((error) => {
        console.error('Failed to load attendance records', error);
      })
      .finally(() => setIsLoading(false));
  }, [user]);

  const attendanceRate = useMemo(() => {
    if (attendanceRecords.length === 0) return 0;
    const presentCount = attendanceRecords.filter((record) => record.status === 'present').length;
    return Math.round((presentCount / attendanceRecords.length) * 100);
  }, [attendanceRecords]);

  const recentAttendance = useMemo(() => {
    return attendanceRecords.slice(0, 5).map((record) => {
      const date = new Date(record.timestamp);
      return {
        dateLabel: date.toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' }),
        present: record.status === 'present',
        score: record.verificationScore,
      };
    });
  }, [attendanceRecords]);

  return (
    <DashboardLayout title="Student Dashboard">
      <div className="space-y-6">
        {/* Stats Grid */}
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Attendance Rate</CardTitle>
              <TrendingUp className="h-4 w-4 text-student" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{attendanceRate}%</div>
              <Progress value={attendanceRate} className="mt-2" />
              <p className="text-xs text-muted-foreground mt-2">
                Based on your biometric check-ins
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Today's Classes</CardTitle>
              <Calendar className="h-4 w-4 text-student" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{TODAY_SCHEDULE.length}</div>
              <p className="text-xs text-muted-foreground mt-2">
                {TODAY_SCHEDULE.filter((c) => c.status === 'present').length} completed
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Verified Sessions</CardTitle>
              <CheckCircle className="h-4 w-4 text-camera-success" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{attendanceRecords.length}</div>
              <p className="text-xs text-muted-foreground mt-2">
                Total biometric verifications
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Next Class</CardTitle>
              <Clock className="h-4 w-4 text-accent" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">14:00</div>
              <p className="text-xs text-muted-foreground mt-2">
                Chemistry in 2 hours
              </p>
            </CardContent>
          </Card>
        </div>

        <div className="grid gap-6 lg:grid-cols-2">
          {/* Today's Schedule */}
          <Card>
            <CardHeader>
              <CardTitle>Today's Schedule</CardTitle>
              <CardDescription>Your classes for today</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {TODAY_SCHEDULE.map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center justify-between p-3 rounded-lg border bg-card hover:bg-accent/5 transition-colors"
                  >
                    <div className="space-y-1">
                      <p className="font-medium">{item.title}</p>
                      <div className="flex items-center gap-3 text-sm text-muted-foreground">
                        <span className="flex items-center gap-1">
                          <Clock className="w-3 h-3" />
                          {item.time}
                        </span>
                        <span>{item.room}</span>
                      </div>
                    </div>
                    <Badge
                      variant={item.status === 'present' ? 'default' : 'outline'}
                      className={item.status === 'present' ? 'bg-camera-success' : ''}
                    >
                      {item.status === 'present' ? 'Present' : 'Upcoming'}
                    </Badge>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* Recent Attendance */}
          <Card>
            <CardHeader>
              <CardTitle>Recent Attendance</CardTitle>
              <CardDescription>Your latest biometric verifications</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {isLoading && <p className="text-sm text-muted-foreground">Loading attendance...</p>}
                {!isLoading && recentAttendance.length === 0 && (
                  <p className="text-sm text-muted-foreground">No attendance records yet.</p>
                )}
                {recentAttendance.map((day, index) => (
                  <div key={index} className="space-y-2">
                    <div className="flex items-center justify-between text-sm">
                      <span className="font-medium">{day.dateLabel}</span>
                      <span className="text-muted-foreground">
                        {day.present ? 'Verified' : 'Missed'}
                      </span>
                    </div>
                    <Progress value={day.present ? 100 : 0} />
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </DashboardLayout>
  );
}
