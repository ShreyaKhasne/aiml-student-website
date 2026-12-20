import { useCallback, useEffect, useRef, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { BarChart3, Bell, BookOpen, CalendarDays, ClipboardCheck, LayoutDashboard, Settings, Trophy, UserRound } from 'lucide-react'
import RoleLayout from '../../components/layout/RoleLayout'
import { scheduleStart, useSchedules } from '../../services/scheduleStore'
import { connectRealtime, getRealtimeSocket } from '../../services/realtime'

interface OpenCvMat {
  delete: () => void
}

interface OpenCvApi {
  Mat: new () => OpenCvMat
  imread: (source: HTMLCanvasElement) => OpenCvMat
  cvtColor: (source: OpenCvMat, destination: OpenCvMat, code: number) => void
  COLOR_RGBA2GRAY: number
}

const navigation = [
  { label: 'Dashboard', icon: LayoutDashboard, path: '/student/dashboard' },
  { label: 'My Examinations', icon: ClipboardCheck, path: '/student/examinations' },
  { label: 'Upcoming Exams', icon: CalendarDays, path: '/student/upcoming' },
  { label: 'Results', icon: Trophy, path: '/student/results' },
  { label: 'Study Resources', icon: BookOpen, path: '/student/resources' },
  { label: 'Performance', icon: BarChart3, path: '/student/performance' },
  { label: 'Notifications', icon: Bell, path: '/student/notifications' },
  { label: 'Profile', icon: UserRound, path: '/student/profile' },
  { label: 'Settings', icon: Settings, path: '/student/settings' },
]

function Countdown({ start }: { start: Date | null }) {
  const [now, setNow] = useState(() => Date.now())

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 1000)
    return () => window.clearInterval(timer)
  }, [])

  if (!start || Number.isNaN(start.getTime())) return <strong className="exam-countdown started">Invalid schedule</strong>
  const remaining = start.getTime() - now
  if (remaining <= 0) {
    const elapsedSeconds = Math.floor((now - start.getTime()) / 1000)
    if (elapsedSeconds < 10800) return <strong className="exam-countdown started">Exam available now</strong>
    return <strong className="exam-countdown started">Exam time passed</strong>
  }

  const totalSeconds = Math.floor(remaining / 1000)
  const days = Math.floor(totalSeconds / 86400)
  const hours = Math.floor((totalSeconds % 86400) / 3600)
  const minutes = Math.floor((totalSeconds % 3600) / 60)
  const seconds = totalSeconds % 60

  return (
    <div className="exam-countdown" aria-live="polite">
      <span>Starts in</span>
      <strong>{days}d {String(hours).padStart(2, '0')}h {String(minutes).padStart(2, '0')}m {String(seconds).padStart(2, '0')}s</strong>
    </div>
  )
}

export function StudentDashboard() {
  const navigate = useNavigate()
  return (
    <RoleLayout title="Student Dashboard" role="Student" name="Ananya Sharma" initials="AS" navigation={navigation}>
      <section className="welcome-row"><div><p className="demo-label">Demo data — backend not connected</p><h2>Welcome, Ananya!</h2><p>View examinations, submissions and academic performance.</p></div></section>
      <section className="stats-grid">
        <article className="stat-card"><div className="stat-icon"><ClipboardCheck /></div><div className="stat-copy"><span>Upcoming Exams</span><strong>3</strong><small>Next 30 days</small></div></article>
        <article className="stat-card"><div className="stat-icon"><Trophy /></div><div className="stat-copy"><span>Average Score</span><strong>82%</strong><small>Current semester</small></div></article>
        <article className="stat-card"><div className="stat-icon"><BookOpen /></div><div className="stat-copy"><span>Subjects</span><strong>6</strong><small>Enrolled this semester</small></div></article>
        <article className="stat-card"><div className="stat-icon"><CalendarDays /></div><div className="stat-copy"><span>Next Exam</span><strong>18 Dec</strong><small>Data Structures</small></div></article>
      </section>
      <section className="dashboard-grid">
        <article className="panel"><div className="panel-heading"><div><h3>Upcoming examinations</h3><p>Your scheduled examinations</p></div></div><div className="table-wrap"><table><thead><tr><th>Examination</th><th>Date</th><th>Time</th><th>Action</th></tr></thead><tbody>
          <tr><td><strong>Data Structures — Mid Semester</strong></td><td>18 Dec 2026</td><td>10:00 AM</td><td><button className="text-button" onClick={() => navigate('/student/exam/data-structures')}>Open exam</button></td></tr>
          <tr><td><strong>Database Management</strong></td><td>20 Dec 2026</td><td>2:00 PM</td><td><button className="text-button" onClick={() => navigate('/student/upcoming')}>View details</button></td></tr>
        </tbody></table></div></article>
        <article className="panel quick-panel"><div className="panel-heading"><div><h3>Quick Actions</h3></div></div><div className="quick-actions">
          <button onClick={() => navigate('/student/examinations')}><span><ClipboardCheck /></span><div><strong>My Examinations</strong><small>View exam status</small></div></button>
          <button onClick={() => navigate('/student/results')}><span><Trophy /></span><div><strong>Results</strong><small>View marks</small></div></button>
          <button onClick={() => navigate('/student/resources')}><span><BookOpen /></span><div><strong>Resources</strong><small>Study materials</small></div></button>
          <button onClick={() => navigate('/student/performance')}><span><BarChart3 /></span><div><strong>Performance</strong><small>Progress analytics</small></div></button>
        </div></article>
      </section>
    </RoleLayout>
  )
}

export function StudentWorkspace({ section }: { section: string }) {
  const [message, setMessage] = useState('')
  const navigate = useNavigate()
  const schedules = useSchedules()
  const title = navigation.find((item) => item.path === `/student/${section}`)?.label || 'Student Workspace'
  const data: Record<string, string[]> = {
    examinations: ['Data Structures — Mid Semester', 'Database Management', 'Operating Systems'],
    upcoming: ['Data Structures — 18 Dec 2026', 'Database Management — 20 Dec 2026'],
    results: ['Data Structures — 84%', 'Database Management — 79%', 'Computer Networks — 83%'],
    resources: ['Data Structures lecture notes', 'Database Management references', 'Operating Systems practice'],
    performance: ['Overall average — 82%', 'Strongest subject — Computer Networks', 'Needs improvement — Operating Systems'],
    notifications: ['Exam schedule updated', 'Result published', 'New study resource added'],
    profile: ['Personal details', 'Academic information', 'Communication preferences'],
    settings: ['Notifications', 'Password and security', 'Accessibility'],
  }
  if (section === 'upcoming') {
    const upcomingExams = schedules.map((schedule) => ({
      ...schedule,
      id: schedule.id,
      title: schedule.name,
      code: schedule.subject,
      start: scheduleStart(schedule),
      duration: '2 hours',
      marks: 100,
      mode: 'Online',
      status: scheduleStart(schedule) && scheduleStart(schedule)!.getTime() - Date.now() < 86400000 ? 'Starting Soon' : 'Scheduled',
    }))
    return (
      <RoleLayout title="Upcoming Exams" role="Student" name="Ananya Sharma" initials="AS" navigation={navigation}>
        <section className="page-heading"><div><p className="demo-label">Demo schedule — backend not connected</p><h2>Upcoming Exams</h2><p>View exam details and the live countdown to each start time.</p></div></section>
        <section className="upcoming-exam-grid">
          {upcomingExams.map((exam) => (
            <article className="panel upcoming-exam-card" key={exam.id}>
              <div className="upcoming-card-top"><span className={`status ${exam.status === 'Starting Soon' ? 'ongoing' : 'scheduled'}`}>{exam.status}</span><Countdown start={exam.start} /></div>
              <h3>{exam.title}</h3>
              <p>{exam.code}</p>
              <div className="upcoming-exam-meta">
                <div><span>Date</span><strong>{exam.start?.toLocaleDateString(undefined, { day: '2-digit', month: 'short', year: 'numeric' }) || exam.date}</strong></div>
                <div><span>Start time</span><strong>{exam.start?.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' }) || exam.time}</strong></div>
                <div><span>Duration</span><strong>{exam.duration}</strong></div>
                <div><span>Marks</span><strong>{exam.marks}</strong></div>
              </div>
              <div className="upcoming-card-actions">
                <button className="outline-button" onClick={() => setMessage(`${exam.title}: examination details opened.`)}>View Details</button>
                <button className="outline-button" onClick={() => setMessage(`${exam.title}: instructions opened.`)}>Instructions</button>
                <button className="primary-button" onClick={() => navigate(`/student/exam/${exam.id}`)}>Start Exam</button>
              </div>
            </article>
          ))}
        </section>
        {message && <p className="import-message upcoming-message">{message}</p>}
      </RoleLayout>
    )
  }
  return (
    <RoleLayout title={title} role="Student" name="Ananya Sharma" initials="AS" navigation={navigation}>
      <section className="page-heading"><div><p className="demo-label">Demo section — backend not connected</p><h2>{title}</h2><p>View and manage {title.toLowerCase()}.</p></div></section>
      <section className="panel role-workspace">
        {(data[section] || ['Overview']).map((item) => <div className="role-list-row" key={item}><strong>{item}</strong><div>
          {section === 'examinations' || section === 'upcoming' ? <button className="text-button" onClick={() => navigate('/student/exam/data-structures')}>Open</button> :
            <button className="text-button" onClick={() => setMessage(`${item}: opened.`)}>Open</button>}
        </div></div>)}
        {message && <p className="import-message">{message}</p>}
      </section>
    </RoleLayout>
  )
}

export function StudentExamPage() {
  const { examId } = useParams()
  const navigate = useNavigate()
  const [answer, setAnswer] = useState('')
  const [submitted, setSubmitted] = useState(false)
  const [submissionReason, setSubmissionReason] = useState('')
  const submittedRef = useRef(false)
  const openCvRef = useRef<OpenCvApi | null>(null)
  const [openCvStatus, setOpenCvStatus] = useState('OpenCV.js loading')
  const videoRef = useRef<HTMLVideoElement>(null)
  const analysisCanvasRef = useRef<HTMLCanvasElement>(null)
  const streamRef = useRef<MediaStream | null>(null)
  const previousFrameRef = useRef<Uint8Array | null>(null)
  const motionCooldownRef = useRef(0)
  const phoneCooldownRef = useRef(0)
  const peopleCooldownRef = useRef(0)
  const tabSwitchCooldownRef = useRef(0)
  const [cameraStatus, setCameraStatus] = useState<'idle' | 'requesting' | 'active' | 'denied'>('idle')
  const [motionStatus, setMotionStatus] = useState('Waiting for camera')
  const [phoneStatus, setPhoneStatus] = useState('Phone detection loading')
  const [peopleStatus, setPeopleStatus] = useState('People detection loading')
  const [deviceMotionStatus, setDeviceMotionStatus] = useState('Not enabled')
  const [tabSwitchCount, setTabSwitchCount] = useState(0)
  const [violations, setViolations] = useState<string[]>([])

  const submitExam = useCallback((reason: string) => {
    if (submittedRef.current) return
    submittedRef.current = true
    setSubmissionReason(reason)
    setSubmitted(true)
    getRealtimeSocket()?.emit('exam:submitted', { examId, reason })
  }, [examId])

  const addViolation = (message: string) => {
    setViolations((current) => current.includes(message) ? current : [message, ...current].slice(0, 5))
    getRealtimeSocket()?.emit('exam:violation', { examId, type: message })
  }

  useEffect(() => {
    let cancelled = false
    let pollTimer: number | undefined

    const activateOpenCv = () => {
      const cv = (window as unknown as { cv?: OpenCvApi }).cv
      if (cv && typeof cv.Mat === 'function' && typeof cv.imread === 'function') {
        openCvRef.current = cv
        setOpenCvStatus('OpenCV.js active')
        return true
      }
      return false
    }

    if (!activateOpenCv()) {
      let script = document.querySelector<HTMLScriptElement>('script[data-opencv-js]')
      if (!script) {
        script = document.createElement('script')
        script.src = 'https://docs.opencv.org/4.10.0/opencv.js'
        script.async = true
        script.dataset.opencvJs = 'true'
        script.onerror = () => setOpenCvStatus('OpenCV.js unavailable')
        document.head.appendChild(script)
      }

      let attempts = 0
      pollTimer = window.setInterval(() => {
        attempts += 1
        if (activateOpenCv() || attempts >= 100) {
          if (pollTimer) window.clearInterval(pollTimer)
          if (!cancelled && attempts >= 100) setOpenCvStatus('OpenCV.js unavailable')
        }
      }, 100)
    }

    return () => {
      cancelled = true
      if (pollTimer) window.clearInterval(pollTimer)
    }
  }, [])

  useEffect(() => {
    connectRealtime()
  }, [])

  useEffect(() => {
    const recordTabSwitch = () => {
      if (document.visibilityState !== 'hidden' && document.hasFocus()) return
      if (Date.now() - tabSwitchCooldownRef.current < 1500) return
      tabSwitchCooldownRef.current = Date.now()
      setTabSwitchCount((count) => count + 1)
      setViolations((current) => {
        const message = 'Tab or window switch detected'
        getRealtimeSocket()?.emit('exam:violation', { examId, type: message })
        return current.includes(message) ? current : [message, ...current].slice(0, 5)
      })
      submitExam('Exam closed because a tab or window switch was detected')
    }

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'hidden') recordTabSwitch()
    }

    document.addEventListener('visibilitychange', handleVisibilityChange)
    window.addEventListener('blur', recordTabSwitch)
    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange)
      window.removeEventListener('blur', recordTabSwitch)
    }
  }, [examId, submitExam])

  useEffect(() => {
    return () => streamRef.current?.getTracks().forEach((track) => track.stop())
  }, [])

  useEffect(() => {
    if (deviceMotionStatus !== 'Monitoring enabled') return
    const handleMotion = (event: DeviceMotionEvent) => {
      const acceleration = event.accelerationIncludingGravity
      if (!acceleration) return
      const magnitude = Math.sqrt(
        (acceleration.x || 0) ** 2 +
        (acceleration.y || 0) ** 2 +
        (acceleration.z || 0) ** 2
      )
      if (magnitude > 18 && Date.now() - motionCooldownRef.current > 10000) {
        motionCooldownRef.current = Date.now()
        addViolation('Unexpected device movement detected')
      }
    }
    window.addEventListener('devicemotion', handleMotion)
    return () => window.removeEventListener('devicemotion', handleMotion)
  }, [deviceMotionStatus])

  useEffect(() => {
    let active = true
    let interval: number | undefined

    const startDetectors = async () => {
      if (cameraStatus !== 'active') return
      const [tf, cocoSsd] = await Promise.all([
        import('@tensorflow/tfjs'),
        import('@tensorflow-models/coco-ssd'),
      ])
      await tf.ready()
      const model = await cocoSsd.load({ base: 'lite_mobilenet_v2' })
      if (!active) return
      setPhoneStatus('Phone detection active')
      setPeopleStatus('People detection active')
      interval = window.setInterval(async () => {
        const video = videoRef.current
        const canvas = analysisCanvasRef.current
        if (!video || !canvas || video.readyState < 2) return

        const width = 320
        const height = 240
        canvas.width = width
        canvas.height = height
        const context = canvas.getContext('2d', { willReadFrequently: true })
        if (!context) return
        context.drawImage(video, 0, 0, width, height)

        const cv = openCvRef.current
        if (cv) {
          const source = cv.imread(canvas)
          const grayscale = new cv.Mat()
          cv.cvtColor(source, grayscale, cv.COLOR_RGBA2GRAY)
          source.delete()
          grayscale.delete()
        }

        const frame = context.getImageData(0, 0, width, height).data
        if (previousFrameRef.current) {
          let changed = 0
          for (let i = 0; i < frame.length; i += 16) {
            const gray = (frame[i] + frame[i + 1] + frame[i + 2]) / 3
            const previous = (previousFrameRef.current[i] + previousFrameRef.current[i + 1] + previousFrameRef.current[i + 2]) / 3
            if (Math.abs(gray - previous) > 28) changed++
          }
          const changedRatio = changed / (frame.length / 16)
          if (changedRatio > 0.09) {
            setMotionStatus('Movement detected')
            if (Date.now() - motionCooldownRef.current > 10000) {
              motionCooldownRef.current = Date.now()
              addViolation('Camera frame movement detected')
            }
          } else {
            setMotionStatus('Scene stable')
          }
        } else {
          setMotionStatus('Calibrating...')
        }
        previousFrameRef.current = new Uint8Array(frame)

        if (Date.now() - phoneCooldownRef.current > 2500) {
          phoneCooldownRef.current = Date.now()
          try {
            const predictions = await model.detect(video)
            const phone = predictions.find((prediction) => prediction.class === 'cell phone')
            setPhoneStatus(phone ? 'Possible mobile phone detected' : 'No phone detected')
            if (phone) {
              addViolation('Possible mobile phone visible in camera')
              submitExam('Exam closed because a mobile phone was detected')
            }

            const people = predictions.filter((prediction) => prediction.class === 'person')
            setPeopleStatus(people.length > 1
              ? `${people.length} people detected`
              : people.length === 1 ? 'One person detected' : 'No person detected')
            if (people.length > 1 && Date.now() - peopleCooldownRef.current > 5000) {
              peopleCooldownRef.current = Date.now()
              addViolation('Multiple people detected in camera')
              submitExam('Exam closed because multiple people were detected')
            }
          } catch {
            setPhoneStatus('Phone detection unavailable')
            setPeopleStatus('People detection unavailable')
          }
        }
      }, 600)
    }

    void startDetectors()
    return () => {
      active = false
      if (interval) window.clearInterval(interval)
    }
  }, [cameraStatus, submitExam])

  const startCamera = async () => {
    setCameraStatus('requesting')
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user' }, audio: false })
      streamRef.current = stream
      if (videoRef.current) videoRef.current.srcObject = stream
      setCameraStatus('active')
      setMotionStatus('Calibrating...')
    } catch {
      setCameraStatus('denied')
      setMotionStatus('Camera unavailable')
    }
  }

  const enableDeviceMotion = async () => {
    try {
      const MotionEvent = DeviceMotionEvent as typeof DeviceMotionEvent & { requestPermission?: () => Promise<'granted' | 'denied'> }
      if (typeof MotionEvent.requestPermission === 'function') {
        const permission = await MotionEvent.requestPermission()
        if (permission !== 'granted') {
          setDeviceMotionStatus('Permission denied')
          return
        }
      }
      setDeviceMotionStatus('Monitoring enabled')
    } catch {
      setDeviceMotionStatus('Device motion unavailable')
    }
  }

  const title = examId?.includes('data') ? 'Data Structures — Mid Semester' : 'Online Examination'
  return (
    <RoleLayout title="Examination" role="Student" name="Ananya Sharma" initials="AS" navigation={navigation}>
      {submitted ? (
        <section className="panel exam-submitted"><h2>Submission received</h2><p>Your answer for <strong>{title}</strong> has been submitted.</p>{submissionReason && <p>{submissionReason}</p>}<button className="primary-button" onClick={() => navigate('/student/dashboard')}>Return to dashboard</button></section>
      ) : (
        <section className="exam-layout">
          <article className="panel exam-question"><div className="panel-heading"><div><h3>{title}</h3><p>Question 1 of 1 · Demo examination</p></div></div><div className="exam-question-body">
            <h2>1. Which data structure uses LIFO ordering?</h2>
            {['Queue', 'Stack', 'Tree', 'Graph'].map((option) => <label className="exam-option" key={option}><input type="radio" name="answer" checked={answer === option} onChange={() => setAnswer(option)} /><span>{option}</span></label>)}
            <button className="primary-button" disabled={!answer} onClick={() => submitExam('Submitted by student')}>Submit examination</button>
          </div></article>
          <aside className="panel exam-side">
            <h3>Exam status</h3><p>Time remaining</p><strong>01:58:42</strong><div className="exam-nav"><b className="active">1</b></div>
            <div className="proctor-preview">
              <video ref={videoRef} autoPlay muted playsInline />
              <canvas ref={analysisCanvasRef} hidden />
              {cameraStatus !== 'active' && <div className="camera-placeholder">Camera preview</div>}
            </div>
            {cameraStatus !== 'active' ? (
              <button className="outline-button camera-button" onClick={startCamera} disabled={cameraStatus === 'requesting'}>{cameraStatus === 'requesting' ? 'Requesting...' : 'Enable Camera'}</button>
            ) : (
              <span className="proctor-live">● Camera active</span>
            )}
            {cameraStatus === 'denied' && <p className="proctor-error">Camera permission was denied. Enable it in browser settings.</p>}
            <div className="proctor-status"><span>Movement</span><strong>{motionStatus}</strong></div>
            <div className="proctor-status"><span>Phone check</span><strong>{phoneStatus}</strong></div>
            <div className="proctor-status"><span>People check</span><strong>{peopleStatus}</strong></div>
            <div className="proctor-status"><span>OpenCV</span><strong>{openCvStatus}</strong></div>
            <div className="proctor-status"><span>Tab switches</span><strong>{tabSwitchCount}</strong></div>
            <button className="outline-button camera-button" onClick={enableDeviceMotion}>Enable Mobile Motion</button>
            <div className="proctor-status"><span>Device motion</span><strong>{deviceMotionStatus}</strong></div>
            {violations.length > 0 && <div className="violation-list"><strong>Detection alerts</strong>{violations.map((violation) => <span key={violation}>{violation}</span>)}</div>}
          </aside>
        </section>
      )}
    </RoleLayout>
  )
}
