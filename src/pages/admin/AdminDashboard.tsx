import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Users, Shield, TrendingUp, AlertCircle, Trash2 } from 'lucide-react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/contexts/AuthContext';
import { deleteUser } from '@/lib/auth-utils';
import { EnrollmentSummary, fetchAllEnrollments, resetEnrollment } from '@/lib/biometric-api';
import { getApiOrigin } from '@/lib/api-client';

export default function AdminDashboard() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [enrollments, setEnrollments] = useState<EnrollmentSummary[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isResetting, setIsResetting] = useState<string | null>(null);
  const navigate = useNavigate();
  const apiOrigin = useMemo(() => getApiOrigin(), []);

  useEffect(() => {
    if (!user || user.role !== 'admin') return;

    const loadEnrollments = async () => {
      setIsLoading(true);
      try {
        const data = await fetchAllEnrollments();
        setEnrollments(data);
      } catch (error: unknown) {
        console.error('Failed to load enrollments', error);
        toast({
          title: 'Failed to load enrollments',
          description: error instanceof Error ? error.message : 'Please try again later.',
          variant: 'destructive',
        });
      } finally {
        setIsLoading(false);
      }
    };

    loadEnrollments();
  }, [user, toast]);

  const stats = useMemo(() => {
    const total = enrollments.length;
    const completed = enrollments.filter((entry) => entry.status === 'completed').length;
    const training = enrollments.filter((entry) => entry.status === 'training').length;
    const issues = enrollments.filter((entry) => entry.status === 'failed').length;

    return {
      total,
      completed,
      enrollmentRate: total > 0 ? Math.round((completed / total) * 100) : 0,
      training,
      issues,
    };
  }, [enrollments]);

  const handleReset = async (userId: string) => {
    try {
      setIsResetting(userId);
      await resetEnrollment(userId);
      setEnrollments((prev) => prev.filter((entry) => entry.user?.id !== userId));
      toast({
        title: 'Enrollment reset',
        description: 'The enrollment has been cleared successfully.',
      });
    } catch (error: unknown) {
      console.error('Failed to reset enrollment', error);
      toast({
        title: 'Reset failed',
        description: error instanceof Error ? error.message : 'Unable to reset enrollment.',
        variant: 'destructive',
      });
    } finally {
      setIsResetting(null);
    }
  };

  const handleDeleteUserInTable = async (userId: string) => {
    try {
      // 1. Delete from local mock DB
      deleteUser(userId);

      // 2. Try to reset/delete enrollment from backend
      try {
        await resetEnrollment(userId);
      } catch (e) {
        console.warn("Could not delete enrollment on backend (might already be gone)", e);
      }

      // 3. Update UI
      setEnrollments((prev) => prev.filter((entry) => entry.user?.id !== userId));

      toast({
        title: 'User Deleted',
        description: 'User and enrollment data removed.',
      });
    } catch (error) {
      console.error('Failed to delete user', error);
      toast({
        title: 'Delete failed',
        description: 'Could not complete deletion.',
        variant: 'destructive',
      });
    }
  };

  return (
    <DashboardLayout title="Administrator Dashboard">
      <div className="space-y-6">
        {/* Stats Grid */}
        <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
          <div className="grid flex-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Tracked Users</CardTitle>
                <Users className="h-4 w-4 text-admin" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{stats.total}</div>
                <p className="text-xs text-muted-foreground mt-2">
                  Users with biometric enrollment records
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Completed Enrollments</CardTitle>
                <Shield className="h-4 w-4 text-camera-success" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{stats.completed}</div>
                <p className="text-xs text-muted-foreground mt-2">
                  {stats.enrollmentRate}% enrollment rate
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">In Training</CardTitle>
                <TrendingUp className="h-4 w-4 text-accent" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{stats.training}</div>
                <p className="text-xs text-muted-foreground mt-2">
                  Awaiting completion
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Issues</CardTitle>
                <AlertCircle className="h-4 w-4 text-destructive" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{stats.issues}</div>
                <p className="text-xs text-muted-foreground mt-2">
                  Enrollments marked as failed
                </p>
              </CardContent>
            </Card>
          </div>
          <div className="flex gap-3">
            <Button onClick={() => navigate('/admin/live-attendance')}>
              Launch Live Capture
            </Button>
          </div>
        </div>

        {/* Biometric Enrollments Table */}
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle>Biometric Enrollments</CardTitle>
                <CardDescription>Manage user biometric registrations</CardDescription>
              </div>
              <Button variant="outline" size="sm" disabled>
                Export Data
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <p className="text-sm text-muted-foreground">Loading enrollment data...</p>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Name</TableHead>
                    <TableHead>Role</TableHead>
                    <TableHead>Email</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Photos</TableHead>
                    <TableHead>Updated</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {enrollments.length === 0 && (
                    <TableRow>
                      <TableCell colSpan={7} className="text-center text-sm text-muted-foreground">
                        No enrollments found.
                      </TableCell>
                    </TableRow>
                  )}
                  {enrollments.map((entry) => (
                    <TableRow key={entry.enrollmentId}>
                      <TableCell className="font-medium">
                        {entry.user?.name || 'Unknown user'}
                      </TableCell>
                      <TableCell className="capitalize">
                        {entry.user?.role || 'n/a'}
                      </TableCell>
                      <TableCell>{entry.user?.email || '—'}</TableCell>
                      <TableCell>
                        <Badge
                          variant={
                            entry.status === 'completed'
                              ? 'default'
                              : entry.status === 'training'
                                ? 'secondary'
                                : 'outline'
                          }
                          className={entry.status === 'completed' ? 'bg-camera-success' : ''}
                        >
                          {entry.status}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <div className="flex gap-2">
                          {entry.frontCapture?.imageUrl && (
                            <Button asChild variant="link" className="px-0">
                              <a
                                href={
                                  entry.frontCapture.imageUrl.startsWith('http')
                                    ? entry.frontCapture.imageUrl
                                    : `${apiOrigin}${entry.frontCapture.imageUrl}`
                                }
                                target="_blank"
                                rel="noopener noreferrer"
                              >
                                Front
                              </a>
                            </Button>
                          )}
                          {entry.sideCapture?.imageUrl && (
                            <Button asChild variant="link" className="px-0">
                              <a
                                href={
                                  entry.sideCapture.imageUrl.startsWith('http')
                                    ? entry.sideCapture.imageUrl
                                    : `${apiOrigin}${entry.sideCapture.imageUrl}`
                                }
                                target="_blank"
                                rel="noopener noreferrer"
                              >
                                Side
                              </a>
                            </Button>
                          )}
                          {!entry.frontCapture?.imageUrl && !entry.sideCapture?.imageUrl && (
                            <span className="text-xs text-muted-foreground">No images</span>
                          )}
                        </div>
                      </TableCell>
                      <TableCell>
                        {new Date(entry.createdAt).toLocaleDateString()}
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex justify-end gap-2">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => entry.user?.id && handleReset(entry.user.id)}
                            disabled={!entry.user?.id || isResetting === entry.user.id}
                            title="Reset Enrollment (Keep User)"
                          >
                            {isResetting === entry.user?.id ? 'Wait...' : 'Reset'}
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            className="text-destructive hover:text-destructive/90 hover:bg-destructive/10"
                            onClick={() => {
                              if (entry.user?.id) {
                                if (confirm('Permanently delete this user and their data?')) {
                                  handleDeleteUserInTable(entry.user.id);
                                }
                              }
                            }}
                            disabled={!entry.user?.id}
                            title="Delete User Completely"
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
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
